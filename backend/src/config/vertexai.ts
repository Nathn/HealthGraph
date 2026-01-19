import { VertexAI } from '@google-cloud/vertexai';

// Initialize Vertex AI client
const project = process.env.GCP_PROJECT_ID || 'test-project';
const location = process.env.GCP_LOCATION || 'us-central1';

if (!process.env.GCP_PROJECT_ID || !process.env.GCP_LOCATION) {
  console.warn('GCP_PROJECT_ID or GCP_LOCATION is not defined. Using default values for testing.');
}

export const vertexAI = new VertexAI({ project, location });
