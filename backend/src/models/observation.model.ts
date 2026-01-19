import { Schema, model, Document } from 'mongoose';

export interface IObservation extends Document {
  patientId: Schema.Types.ObjectId;
  fhirId?: string;
  type: string;
  category: string;
  value: number;
  unit: string;
  effectiveDateTime: Date;
  timestamp: Date;
  status: string;
  interpretation?: string;
  notes?: string;
  source: string;
}

const ObservationSchema = new Schema(
  {
    patientId: { type: Schema.Types.ObjectId, ref: 'Patient', required: true, index: true },
    fhirId: { type: String, unique: true, sparse: true },
    type: { type: String, required: true },
    category: { type: String, default: 'vital-signs' },
    value: { type: Number, required: true },
    unit: { type: String },
    effectiveDateTime: { type: Date, required: true },
    timestamp: { type: Date, required: true },
    status: { type: String, default: 'final' },
    interpretation: { type: String },
    notes: { type: String },
    source: { type: String, required: true, default: 'FHIR' },
  },
  { timestamps: true },
);

export const Observation = model<IObservation>('Observation', ObservationSchema);
