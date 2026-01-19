import { Router, Request, Response } from 'express';
import { Patient } from '../../models/patient.model';
import { Observation } from '../../models/observation.model';

const router = Router();

/**
 * GET /api/patients
 * Récupère la liste de tous les patients avec pagination
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;

    const [patients, total] = await Promise.all([
      Patient.find().skip(skip).limit(limit).sort({ createdAt: -1 }),
      Patient.countDocuments(),
    ]);

    res.json({
      patients,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    console.error('Error fetching patients:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to fetch patients',
    });
  }
});

/**
 * GET /api/patients/search
 * Recherche des patients par nom
 */
router.get('/search', async (req: Request, res: Response) => {
  try {
    const { q } = req.query;

    if (!q) {
      return res.status(400).json({ error: 'Missing search query parameter: q' });
    }

    const searchRegex = new RegExp(q as string, 'i');

    const patients = await Patient.find({
      $or: [
        { 'name.first': searchRegex },
        { 'name.last': searchRegex },
      ],
    }).limit(20);

    res.json({ patients });
  } catch (error) {
    console.error('Error searching patients:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to search patients',
    });
  }
});

/**
 * GET /api/patients/:id
 * Récupère un patient par son ID
 */
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const patient = await Patient.findById(id);

    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    res.json({ patient });
  } catch (error) {
    console.error('Error fetching patient:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to fetch patient',
    });
  }
});

/**
 * GET /api/patients/:id/full
 * Récupère un patient avec toutes ses observations
 */
router.get('/:id/full', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const patient = await Patient.findById(id);

    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    const observations = await Observation.find({ patientId: id }).sort({
      effectiveDateTime: -1,
    });

    res.json({
      patient: {
        ...patient.toObject(),
        observations,
      },
    });
  } catch (error) {
    console.error('Error fetching patient with observations:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to fetch patient data',
    });
  }
});

/**
 * GET /api/patients/:id/observations
 * Récupère les observations d'un patient avec filtres optionnels
 */
router.get('/:id/observations', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { type, startDate, endDate, limit } = req.query;

    // Vérifier que le patient existe
    const patient = await Patient.findById(id);
    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    // Construire la requête de filtrage
    const query: any = { patientId: id };

    if (type) {
      query.type = type;
    }

    if (startDate || endDate) {
      query.effectiveDateTime = {};
      if (startDate) {
        query.effectiveDateTime.$gte = new Date(startDate as string);
      }
      if (endDate) {
        query.effectiveDateTime.$lte = new Date(endDate as string);
      }
    }

    let observationsQuery = Observation.find(query).sort({ effectiveDateTime: -1 });

    if (limit) {
      observationsQuery = observationsQuery.limit(parseInt(limit as string));
    }

    const observations = await observationsQuery;

    res.json({ observations });
  } catch (error) {
    console.error('Error fetching observations:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to fetch observations',
    });
  }
});

/**
 * POST /api/patients
 * Crée un nouveau patient
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const patientData = req.body;

    // Validation basique
    if (!patientData.fhirId || !patientData.name) {
      return res.status(400).json({ error: 'Missing required fields: fhirId, name' });
    }

    const patient = new Patient(patientData);
    await patient.save();

    res.status(201).json({ patient });
  } catch (error) {
    console.error('Error creating patient:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to create patient',
    });
  }
});

/**
 * PUT /api/patients/:id
 * Met à jour un patient
 */
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Empêcher la modification de certains champs
    delete updates._id;
    delete updates.fhirId;
    delete updates.createdAt;

    const patient = await Patient.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    });

    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    res.json({ patient });
  } catch (error) {
    console.error('Error updating patient:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to update patient',
    });
  }
});

/**
 * DELETE /api/patients/:id
 * Supprime un patient et ses observations
 */
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const patient = await Patient.findByIdAndDelete(id);

    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    // Supprimer également toutes les observations du patient
    await Observation.deleteMany({ patientId: id });

    res.json({
      message: 'Patient and associated observations deleted successfully',
      patientId: id,
    });
  } catch (error) {
    console.error('Error deleting patient:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to delete patient',
    });
  }
});

/**
 * GET /api/patients/:id/timeline
 * Récupère une timeline des observations pour visualisation
 */
router.get('/:id/timeline', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { days = 30 } = req.query;

    const patient = await Patient.findById(id);
    if (!patient) {
      return res.status(404).json({ error: 'Patient not found' });
    }

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days as string));

    const observations = await Observation.find({
      patientId: id,
      effectiveDateTime: { $gte: startDate },
    }).sort({ effectiveDateTime: 1 });

    // Grouper les observations par type pour faciliter la visualisation
    const timeline: any = {};
    observations.forEach((obs) => {
      if (!timeline[obs.type]) {
        timeline[obs.type] = [];
      }
      timeline[obs.type].push({
        date: obs.effectiveDateTime,
        value: obs.value,
        unit: obs.unit,
        status: obs.status,
      });
    });

    res.json({
      patientId: id,
      patientName: `${patient.name.first} ${patient.name.last}`,
      period: {
        start: startDate,
        end: new Date(),
        days: parseInt(days as string),
      },
      timeline,
    });
  } catch (error) {
    console.error('Error fetching timeline:', error);
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to fetch timeline',
    });
  }
});

export default router;
