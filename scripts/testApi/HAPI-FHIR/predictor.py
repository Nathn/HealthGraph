import json
import sys
import argparse

def predict_risk(systolic_bp: int, diastolic_bp: int, heart_rate: int, bmi: float, age: int, conditions: list[str]) -> dict:
    """
    Placeholder for a real ML model.
    Calculates risk scores based on multiple factors.
    """
    # --- Cardiac Risk Calculation ---
    cardiac_risk = 0.05  # Base risk

    # Blood Pressure Contribution
    if systolic_bp > 180 or diastolic_bp > 120:
        cardiac_risk += 0.4
    elif systolic_bp > 160 or diastolic_bp > 100:
        cardiac_risk += 0.3
    elif systolic_bp > 140 or diastolic_bp > 90:
        cardiac_risk += 0.2
    elif systolic_bp < 90 or diastolic_bp < 60:
        cardiac_risk += 0.1

    # Heart Rate Contribution
    if heart_rate > 100:
        cardiac_risk += 0.1 # Tachycardia
    if heart_rate < 60:
        cardiac_risk += 0.05 # Bradycardia

    # BMI Contribution
    if bmi > 30:
        cardiac_risk += 0.15 # Obesity
    elif bmi > 25:
        cardiac_risk += 0.05 # Overweight

    # Age Contribution
    if age > 60:
        cardiac_risk += 0.15
    elif age > 45:
        cardiac_risk += 0.05

    # Conditions Contribution
    if any(c in 'hypertension' for c in conditions):
        cardiac_risk += 0.1
    if any(c in 'myocardial infarction' for c in conditions):
        cardiac_risk += 0.2 # History of heart attack
    if any(c in 'diabetes' for c in conditions):
        cardiac_risk += 0.1

    # --- Respiratory Risk Calculation ---
    respiratory_risk = 0.05 # Base risk

    # BMI Contribution
    if bmi > 30:
        respiratory_risk += 0.2 # Obesity is a major factor

    # Conditions Contribution
    if any(c in 'asthma' for c in conditions):
        respiratory_risk += 0.3
    if any(c in 'pneumonia' for c in conditions):
        respiratory_risk += 0.2

    # Final scores, capped at 1.0
    final_cardiac_risk = min(round(cardiac_risk, 2), 1.0)
    final_respiratory_risk = min(round(respiratory_risk, 2), 1.0)

    return {
        'scores': [
            {
                'type': 'cardiac_risk',
                'value': final_cardiac_risk,
                'explanation': f'Cardiac risk based on BP ({systolic_bp}/{diastolic_bp}), HR ({heart_rate}), BMI ({bmi}), age ({age}), and conditions.'
            },
            {
                'type': 'respiratory_risk',
                'value': final_respiratory_risk,
                'explanation': f'Respiratory risk based on BMI ({bmi}) and conditions like asthma/pneumonia.'
            }
        ]
    }

def main():
    parser = argparse.ArgumentParser(description='Predict health risks based on multiple vital signs and conditions.')
    parser.add_argument('--systolic-bp', type=int, required=True)
    parser.add_argument('--diastolic-bp', type=int, required=True)
    parser.add_argument('--heart-rate', type=int, required=True)
    parser.add_argument('--bmi', type=float, required=True)
    parser.add_argument('--age', type=int, required=True)
    # Use nargs='*' to accept multiple condition strings
    parser.add_argument('--conditions', nargs='*', default=[], help='List of pre-existing conditions')
    args = parser.parse_args()

    # Lowercase conditions for robust matching
    conditions_lower = [c.lower() for c in args.conditions]

    prediction = predict_risk(
        systolic_bp=args.systolic_bp, 
        diastolic_bp=args.diastolic_bp, 
        heart_rate=args.heart_rate, 
        bmi=args.bmi, 
        age=args.age, 
        conditions=conditions_lower
    )
    
    json.dump(prediction, sys.stdout)

if __name__ == '__main__':
    main()
