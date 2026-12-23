import { AbstractControl, ValidationErrors, ValidatorFn } from "@angular/forms";
export function urgentDescriptionValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
        const priority = control.get('priority')?.value
        const description = control.get('description')?.value?.trim() ?? '';
        if (priority === 'urgent' && description.length < 20) {
           return{
            urgentDescription:{
                requiredLength:20,
                actualLength:description.length
            }
           }
        }
        
        return null
    }
}