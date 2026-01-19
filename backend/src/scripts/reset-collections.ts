import mongoose from 'mongoose';
import connectToDatabase from '../config/database';
import { initializeVault } from '../config/vault';

/**
 * Script pour supprimer et recréer toutes les collections MongoDB
 * Utilisation: npx ts-node src/scripts/reset-collections.ts
 */

async function resetCollections() {
  try {
    console.log('🔐 Chargement des secrets depuis Vault...');
    await initializeVault();
    
    console.log('🔄 Connexion à MongoDB...');
    await connectToDatabase();

    console.log('📋 Liste des collections existantes:');
    const db = mongoose.connection.db;
    if (!db) {
      throw new Error('Database connection not established');
    }
    
    const collections = await db.listCollections().toArray();
    collections.forEach((col) => {
      console.log(`   - ${col.name} (type: ${col.type})`);
    });

    // Supprimer toutes les collections
    console.log('\n🗑️  Suppression des collections...');
    for (const collection of collections) {
      await db.dropCollection(collection.name);
      console.log(`   ✅ Supprimé: ${collection.name}`);
    }

    console.log('\n✨ Recréation des collections avec les bons schémas...');

    // Importer les modèles pour forcer la création des collections
    const { Patient } = await import('../models/patient.model');
    const { Observation } = await import('../models/observation.model');

    // Créer les index
    await Patient.createIndexes();
    console.log('   ✅ Collection "patients" créée avec index');

    await Observation.createIndexes();
    console.log('   ✅ Collection "observations" créée avec index');

    console.log('\n🎉 Toutes les collections ont été réinitialisées avec succès!');
    console.log('\nCollections finales:');
    const finalCollections = await db.listCollections().toArray();
    finalCollections.forEach((col) => {
      console.log(`   - ${col.name}`);
    });

    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur lors de la réinitialisation:', error);
    process.exit(1);
  }
}

// Exécuter le script
resetCollections();
