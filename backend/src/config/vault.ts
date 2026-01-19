import axios, { AxiosInstance } from 'axios';

/**
 * Client Vault pour récupérer les secrets de manière centralisée
 * Documentation: https://developer.hashicorp.com/vault/api-docs
 */

interface VaultConfig {
  address: string;
  token: string;
}

interface VaultSecret {
  [key: string]: any;
}

interface VaultResponse {
  data: {
    data: VaultSecret;
    metadata?: any;
  };
}

class VaultClient {
  private client: AxiosInstance;
  private token: string;
  private mounted: boolean = false;

  constructor(config: VaultConfig) {
    this.token = config.token;
    
    this.client = axios.create({
      baseURL: config.address,
      timeout: 5000,
      headers: {
        'X-Vault-Token': this.token,
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * Vérifie si Vault est accessible
   */
  async healthCheck(): Promise<boolean> {
    try {
      const response = await this.client.get('/v1/sys/health');
      return response.status === 200;
    } catch (error) {
      console.error('Vault health check failed:', error);
      return false;
    }
  }

  /**
   * Récupère un secret depuis Vault KV v2
   */
  async getSecret(path: string): Promise<VaultSecret | null> {
    try {
      const response = await this.client.get<VaultResponse>(`/v1/secret/data/${path}`);
      return response.data.data.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        console.warn(`Secret not found: ${path}`);
        return null;
      }
      console.error(`Error getting secret ${path}:`, error);
      return null;
    }
  }

  /**
   * Écrit un secret dans Vault KV v2
   */
  async writeSecret(path: string, data: VaultSecret): Promise<boolean> {
    try {
      await this.client.post(`/v1/secret/data/${path}`, { data });
      return true;
    } catch (error) {
      console.error(`Error writing secret ${path}:`, error);
      return false;
    }
  }

  /**
   * Récupère tous les secrets d'application
   */
  async getAllAppSecrets(): Promise<{
    apiKeys?: VaultSecret;
    database?: VaultSecret;
    security?: VaultSecret;
  }> {
    const [apiKeys, database, security] = await Promise.all([
      this.getSecret('healthgraph/api-keys'),
      this.getSecret('healthgraph/database'),
      this.getSecret('healthgraph/security'),
    ]);

    return {
      apiKeys: apiKeys || undefined,
      database: database || undefined,
      security: security || undefined,
    };
  }

  /**
   * Initialise les secrets par défaut si Vault est vide
   */
  async initializeDefaultSecrets(): Promise<boolean> {
    try {
      // Vérifier si les secrets existent déjà
      const existing = await this.getSecret('healthgraph/api-keys');
      if (existing) {
        console.log('✓ Vault secrets already initialized');
        return true;
      }

      console.log('Initializing Vault with default secrets from environment...');

      // API Keys
      await this.writeSecret('healthgraph/api-keys', {
        openweather: process.env.OPENWEATHER_API_KEY || '',
        waqi: process.env.WAQI_API_KEY || '',
        openaq: process.env.OPENAQ_API_KEY || '',
      });

      // Database credentials
      await this.writeSecret('healthgraph/database', {
        mongodb_uri: process.env.MONGODB_URI || '',
        mongodb_username: process.env.MONGODB_USERNAME || 'admin',
        mongodb_password: process.env.MONGODB_PASSWORD || 'admin123',
        mongodb_database: process.env.MONGODB_DATABASE || 'healthgraph-dev',
        redis_host: process.env.REDIS_HOST || 'redis',
        redis_port: process.env.REDIS_PORT || '6379',
      });

      // Security secrets
      await this.writeSecret('healthgraph/security', {
        jwt_secret: process.env.JWT_SECRET || 'change_me_in_production',
        session_secret: process.env.SESSION_SECRET || 'change_me_in_production',
      });

      // FHIR configuration
      await this.writeSecret('healthgraph/fhir', {
        server_url: process.env.FHIR_SERVER_URL || 'http://localhost:8080/fhir',
        client_id: process.env.FHIR_CLIENT_ID || 'healthgraph-client',
        client_secret: process.env.FHIR_CLIENT_SECRET || 'change_me_in_production',
      });

      console.log('✓ Vault initialized with default secrets');
      return true;
    } catch (error) {
      console.error('Failed to initialize Vault secrets:', error);
      return false;
    }
  }

  /**
   * Charge tous les secrets depuis Vault et les injecte dans process.env
   */
  async loadSecretsIntoEnv(): Promise<boolean> {
    try {
      const secrets = await this.getAllAppSecrets();
      
      if (!secrets) {
        throw new Error('❌ No secrets found in Vault at secret/healthgraph/');
      }

      // Vérifier les secrets critiques
      const missingSecrets: string[] = [];

      // API Keys
      if (!secrets.apiKeys) {
        missingSecrets.push('api-keys (entire section)');
      } else {
        if (!secrets.apiKeys.openweather) missingSecrets.push('api-keys.openweather');
        if (!secrets.apiKeys.waqi) missingSecrets.push('api-keys.waqi');
        if (!secrets.apiKeys.openaq) missingSecrets.push('api-keys.openaq');

        process.env.OPENWEATHER_API_KEY = secrets.apiKeys.openweather;
        process.env.WAQI_API_KEY = secrets.apiKeys.waqi;
        process.env.OPENAQ_API_KEY = secrets.apiKeys.openaq;
      }

      // Database
      if (!secrets.database) {
        missingSecrets.push('database (entire section)');
      } else {
        if (!secrets.database.mongodb_uri) missingSecrets.push('database.mongodb_uri');
        if (!secrets.database.mongodb_username) missingSecrets.push('database.mongodb_username');
        if (!secrets.database.mongodb_password) missingSecrets.push('database.mongodb_password');

        process.env.MONGODB_URI = secrets.database.mongodb_uri;
        process.env.MONGODB_USERNAME = secrets.database.mongodb_username;
        process.env.MONGODB_PASSWORD = secrets.database.mongodb_password;
        process.env.MONGODB_DATABASE = secrets.database.mongodb_database || 'healthgraph-dev';
        process.env.REDIS_HOST = secrets.database.redis_host || 'redis';
        process.env.REDIS_PORT = secrets.database.redis_port || '6379';
      }

      // Security
      if (!secrets.security) {
        missingSecrets.push('security (entire section)');
      } else {
        if (!secrets.security.jwt_secret) missingSecrets.push('security.jwt_secret');
        if (!secrets.security.session_secret) missingSecrets.push('security.session_secret');

        process.env.JWT_SECRET = secrets.security.jwt_secret;
        process.env.SESSION_SECRET = secrets.security.session_secret;
      }

      if (missingSecrets.length > 0) {
        throw new Error(
          `❌ Missing required secrets in Vault:\n${missingSecrets.map(s => `  - ${s}`).join('\n')}\n\n` +
          'Please initialize Vault with:\n' +
          '  ./scripts/init-vault-docker.ps1'
        );
      }

      console.log('✓ Secrets loaded from Vault into environment');
      return true;
    } catch (error) {
      if (error instanceof Error) {
        throw error; // Re-throw pour que initializeVault() catch
      }
      throw new Error('❌ Unknown error loading secrets from Vault');
    }
  }
}

/**
 * Initialise le client Vault et charge les secrets
 */
export async function initializeVault(): Promise<VaultClient | null> {
  const vaultAddress = process.env.VAULT_ADDR || 'http://vault:8200';
  const vaultToken = process.env.VAULT_TOKEN || 'dev-token-123';

  console.log(`Connecting to Vault at ${vaultAddress}...`);

  const vault = new VaultClient({
    address: vaultAddress,
    token: vaultToken,
  });

  // Vérifier la connexion
  const isHealthy = await vault.healthCheck();
  if (!isHealthy) {
    throw new Error('❌ Vault is not accessible. Make sure Vault is running and accessible at ' + vaultAddress);
  }

  console.log('✓ Connected to Vault');

  // Vérifier que les secrets existent
  const apiKeys = await vault.getSecret('healthgraph/api-keys');
  if (!apiKeys) {
    throw new Error(
      '❌ Vault secrets not found!\n' +
      'Please initialize Vault first with:\n' +
      '  ./scripts/init-vault-docker.ps1\n' +
      'or manually using the Vault CLI'
    );
  }

  console.log('✓ Vault secrets found');

  // Charger les secrets dans l'environnement
  const loaded = await vault.loadSecretsIntoEnv();
  if (!loaded) {
    throw new Error('❌ Failed to load secrets from Vault');
  }

  return vault;
}

export default VaultClient;
