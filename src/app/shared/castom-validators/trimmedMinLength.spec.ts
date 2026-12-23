import { FormControl } from '@angular/forms';
import { trimmedMinLength } from './trimmedMinLength';

describe('trimmedMinLength', () => {

    const validator = trimmedMinLength(5);

    it('should return null for valid value', () => {
        const control = new FormControl('Angular');

        expect(validator(control)).toBeNull();
    });

    it('should return error for short value', () => {
        const control = new FormControl('Test');

        expect(validator(control)).toEqual({
            trimmedMinLength: {
                requiredLength: 5,
                actualLength: 4
            }
        });
    });

    it('should ignore spaces at the beginning and end', () => {
        const control = new FormControl('  Angular  ');

        expect(validator(control)).toBeNull();
    });

    it('should reject only spaces', () => {
        const control = new FormControl('     ');

        expect(validator(control)).toEqual({
            trimmedMinLength: {
                requiredLength: 5,
                actualLength: 0
            }
        });
    });

});
