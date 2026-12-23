import { AbstractControl, ValidationErrors, ValidatorFn } from "@angular/forms";
export function trimmedMinLength(minLengh: number): ValidatorFn {
    return (control: AbstractControl<string>): ValidationErrors | null => {
        const value = control.value
        if (!value) {
            return null
        }
        const trimmedValue = value.trim()
        if (trimmedValue.length < minLengh) {
            return {
                trimmedMinLength: {
                    requiredLength: minLengh,
                    actualLength: trimmedValue.length
                }
            }
        }
        return null
    }
}