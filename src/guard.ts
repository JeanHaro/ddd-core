import { Result } from "./result";

export class Guard {
    static againstNullOrUndefined<T>( value: T, name: string ): Result<void> {
        if ( value === null || value === undefined ) return Result.fail(`${name} no puede ser null o undefined`);

        return Result.ok();
    }

    static againstEmpty ( value: string, name: string ): Result<void> {
        if ( value.trim() === '' ) return Result.fail(`${name} no puede estar vacío`);

        return Result.ok();
    }

    static againstNegative ( value: number, name: string ): Result<void> {
        if ( value < 0 ) return Result.fail(`${name} no puede ser negativo`);

        return Result.ok();
    }

    static inRange( 
        value: number, 
        min: number, 
        max: number, 
        name: string 
    ): Result<void> {
        if ( value < min  ) return Result.fail(`${name} no debe ser menos que ${min}`);

        if ( value > max ) return Result.fail(`${name} no debe ser mayor que ${max}`)

        return Result.ok();
    }

    static againstMinLength( 
        value: string, 
        min: number, 
        name: string
    ): Result<void> {
        if ( value.length < min ) return Result.fail(`${name} no puede tener menos de ${min} caracteres`);

        return Result.ok();
    }

    static againstMaxLength( 
        value: string, 
        max: number, 
        name: string
    ): Result<void> {
        if ( value.length > max ) return Result.fail(`${name} no puede tener mas de ${max} caracteres`);

        return Result.ok();
    }

    static againstZero( 
        value: number, 
        name: string 
    ): Result<void> {
        if ( value === 0 ) return Result.fail(`${name} no puede ser 0`);

        return Result.ok();
    }

    static isOneOf<T>(
        value: T,
        allowedValues: T[],  
        name: string
    ): Result<void> {
        if (!allowedValues.includes(value)) {
            return Result.fail(`${name} debe ser uno de: ${allowedValues.join(', ')}`);
        }
        return Result.ok();
    }
}