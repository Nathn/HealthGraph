import { runDataCollector } from '../../agents/collector';
import { Patient } from '../../models/patient.model';
import { Observation } from '../../models/observation.model';
import { FhirPatientSearchService } from '../../services/fhir';

// Mock des modules
jest.mock('../../models/patient.model');
jest.mock('../../models/observation.model');
jest.mock('../../services/fhir');

const mockPatientBulkWrite = Patient.bulkWrite as jest.Mock;
const mockPatientFind = Patient.find as jest.Mock;
const mockObservationBulkWrite = Observation.bulkWrite as jest.Mock;
const MockFhirService = FhirPatientSearchService as jest.MockedClass<typeof FhirPatientSearchService>;

describe('DataCollector Agent', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    // Mock des appels DB
    mockPatientFind.mockImplementation(() => ({
      select: jest.fn().mockResolvedValue([
        { _id: '60d5f3f77b8d9a001f8d3b8e', fhirId: '12345' },
      ]),
    }));
    mockPatientBulkWrite.mockResolvedValue({} as any);
    mockObservationBulkWrite.mockResolvedValue({ insertedCount: 5 } as any);
  });

  const mockFhirData = [
    {
      id: '12345',
      patient: { 
        name: [{ family: 'Test', given: ['Patient'] }],
        birthDate: '1980-01-01',
        gender: 'male'
      },
      conditions: [
        { code: { coding: [{ display: 'Hypertension' }] } }
      ],
      medications: [
        { medicationCodeableConcept: { coding: [{ display: 'Aspirin' }] } }
      ],
      observations: [
        {
          code: { coding: [{ display: 'Blood Pressure' }] },
          valueQuantity: { value: 120, unit: 'mmHg' },
          effectiveDateTime: '2025-01-01T10:00:00Z'
        }
      ],
    },
  ];

  it('should fetch FHIR data and save to DB', async () => {
    // Mock du service FHIR
    const mockSearchQualifiedPatients = jest.fn().mockResolvedValue(mockFhirData);
    MockFhirService.prototype.searchQualifiedPatients = mockSearchQualifiedPatients;

    const result = await runDataCollector(1);

    expect(mockSearchQualifiedPatients).toHaveBeenCalledWith({
      maxPatients: 1,
      maxAttempts: 50,
    });
    expect(mockPatientBulkWrite).toHaveBeenCalled();
    expect(mockObservationBulkWrite).toHaveBeenCalled();
    expect(result.patientCount).toBe(1);
    expect(result.observationCount).toBe(5);
  });

  it('should handle empty patient data', async () => {
    const mockSearchQualifiedPatients = jest.fn().mockResolvedValue([]);
    MockFhirService.prototype.searchQualifiedPatients = mockSearchQualifiedPatients;

    const result = await runDataCollector(1);

    expect(result.patientCount).toBe(0);
    expect(result.observationCount).toBe(0);
    expect(mockPatientBulkWrite).not.toHaveBeenCalled();
  });

  it('should handle FHIR service errors', async () => {
    const mockSearchQualifiedPatients = jest.fn().mockRejectedValue(new Error('FHIR service error'));
    MockFhirService.prototype.searchQualifiedPatients = mockSearchQualifiedPatients;

    await expect(runDataCollector(1)).rejects.toThrow('FHIR service error');
  });

  it('should handle database errors', async () => {
    const mockSearchQualifiedPatients = jest.fn().mockResolvedValue(mockFhirData);
    MockFhirService.prototype.searchQualifiedPatients = mockSearchQualifiedPatients;
    
    mockPatientBulkWrite.mockRejectedValue(new Error('Database error'));

    await expect(runDataCollector(1)).rejects.toThrow('Database error');
  });
});
