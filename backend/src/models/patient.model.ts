import { Schema, model, Document } from 'mongoose';

export interface IPatient extends Document {
  fhirId: string;
  name: {
    first: string;
    last: string;
  };
  birthDate: Date;
  gender: string;
  allergies: string[];
  conditions: string[];
  medications: string[];
}

const PatientSchema = new Schema(
  {
    fhirId: { type: String, required: true, unique: true, index: true },
    name: {
      first: { type: String, required: true },
      last: { type: String, required: true },
    },
    birthDate: { type: Date },
    gender: { type: String },
    allergies: [{ type: String }],
    conditions: [{ type: String }],
    medications: [{ type: String }],
  },
  { timestamps: true },
);

export const Patient = model<IPatient>('Patient', PatientSchema);
