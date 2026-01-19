import { Router } from 'express';
import weatherRoutes from './weather.routes';
import airQualityRoutes from './air-quality.routes';
import openaqRoutes from './openaq.routes';
import agentsRoutes from './agents';
import patientsRoutes from './patients.routes';

const router = Router();

// Monter les différentes routes
router.use('/weather', weatherRoutes);
router.use('/air-quality', airQualityRoutes);
router.use('/openaq', openaqRoutes);
router.use('/agents', agentsRoutes);
router.use('/patients', patientsRoutes);

export default router;
