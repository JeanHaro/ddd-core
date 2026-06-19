import { describe, it, expect } from 'vitest';
import { Result } from './result.js';
import { ValueObject } from './value-object.js';
import { AggregateRoot } from './aggregate-root.js';
import { DomainEvent } from './domain-event.js';
import { Guard } from './guard.js';
import { Mapper } from './mapper.js';
import { Entity } from './entity.js';

interface UserPersistence {
    id: string;
    name: string;
}

// --- Value Object de ejemplo ---
class Email extends ValueObject<string> {
    private constructor(value: string) {
        super(value);
    }

    static create(value: string): Result<Email> {
        const guard = Guard.againstEmpty(value, 'email');
        if (guard.isFailure()) return Result.fail(guard.getError());

        if (!value.includes('@')) return Result.fail('Email inválido');
        return Result.ok(new Email(value.toLowerCase()));
    }
}

// --- Domain Event de ejemplo ---
class OrderConfirmedEvent extends DomainEvent {
    constructor(public readonly orderId: string) {
        super();
    }

    getEventName(): string {
        return 'OrderConfirmed';
    }
}

// --- Aggregate Root de ejemplo ---
class Order extends AggregateRoot<string> {
    private status: 'pending' | 'confirmed' = 'pending';

    private constructor(id: string) {
        super(id);
    }

    static create(id: string): Result<Order> {
        return Result.ok(new Order(id));
    }

    confirm(): Result<void> {
        if (this.status !== 'pending') {
            return Result.fail('Solo se puede confirmar una orden pendiente');
        }
        this.status = 'confirmed';
        this.addDomainEvent(new OrderConfirmedEvent(this.getId()));
        return Result.ok();
    }

    getStatus(): string {
        return this.status;
    }
}


class UserDomainExample extends Entity<string> {
    private constructor(id: string, private name: string) {
        super(id);
    }

    static create(id: string, name: string): UserDomainExample {
        return new UserDomainExample(id, name);
    }

    getName(): string {
        return this.name;
    }
}

class UserMapper implements Mapper<UserDomainExample, UserPersistence> {
    toDomain(persistence: UserPersistence): UserDomainExample {
        return UserDomainExample.create(persistence.id, persistence.name);
    }

    toPersistence(domain: UserDomainExample): UserPersistence {
        return {
            id: domain.getId(),
            name: domain.getName()
        };
    }
}

describe('ddd-core integration', () => {
    it('Email válido se crea correctamente', () => {
        const result = Email.create('JEAN@GMAIL.COM');
        expect(result.isSuccess()).toBe(true);
        expect(result.getValue().getValue()).toBe('jean@gmail.com');
    });

    it('Email vacío falla con Guard', () => {
        const result = Email.create('');
        expect(result.isFailure()).toBe(true);
    });

    it('dos Emails con mismo valor son equals', () => {
        const e1 = Email.create('jean@gmail.com').getValue();
        const e2 = Email.create('jean@gmail.com').getValue();
        expect(e1.equals(e2)).toBe(true);
    });

    it('Order confirma y dispara un Domain Event', () => {
        const order = Order.create('order-1').getValue();
        const result = order.confirm();

        expect(result.isSuccess()).toBe(true);
        expect(order.getStatus()).toBe('confirmed');

        const events = order.getDomainEvents();
        expect(events).toHaveLength(1);
        expect(events[0].getEventName()).toBe('OrderConfirmed');
    });

    it('Order no se puede confirmar dos veces', () => {
        const order = Order.create('order-1').getValue();
        order.confirm();
        const second = order.confirm();
        expect(second.isFailure()).toBe(true);
    });

    it('clearEvents() vacía los domain events', () => {
        const order = Order.create('order-1').getValue();
        order.confirm();
        order.clearEvents();
        expect(order.getDomainEvents()).toHaveLength(0);
    });
});

describe('Guard utilities', () => {
    it('againstNullOrUndefined falla con null', () => {
        const result = Guard.againstNullOrUndefined(null, 'campo');
        expect(result.isFailure()).toBe(true);
    });

    it('againstNullOrUndefined pasa con 0 (no debe ser falso positivo)', () => {
        const result = Guard.againstNullOrUndefined(0, 'campo');
        expect(result.isSuccess()).toBe(true);
    });

    it('againstMinLength falla si el string es muy corto', () => {
        const result = Guard.againstMinLength('ab', 5, 'nombre');
        expect(result.isFailure()).toBe(true);
    });

    it('againstMinLength pasa si cumple la longitud mínima', () => {
        const result = Guard.againstMinLength('abcdef', 5, 'nombre');
        expect(result.isSuccess()).toBe(true);
    });

    it('againstMaxLength falla si el string es muy largo', () => {
        const result = Guard.againstMaxLength('abcdefgh', 5, 'nombre');
        expect(result.isFailure()).toBe(true);
    });

    it('againstZero falla con 0', () => {
        const result = Guard.againstZero(0, 'cantidad');
        expect(result.isFailure()).toBe(true);
    });

    it('againstZero pasa con cualquier número distinto de 0', () => {
        const result = Guard.againstZero(5, 'cantidad');
        expect(result.isSuccess()).toBe(true);
    });

    it('isOneOf falla si el valor no está en la lista permitida', () => {
        const result = Guard.isOneOf('purple', ['dark', 'light'], 'theme');
        expect(result.isFailure()).toBe(true);
    });

    it('isOneOf pasa si el valor está en la lista permitida', () => {
        const result = Guard.isOneOf('dark', ['dark', 'light'], 'theme');
        expect(result.isSuccess()).toBe(true);
    });

    it('isOneOf funciona con números, no solo strings', () => {
        const result = Guard.isOneOf(3, [1, 2, 3, 4, 5], 'level');
        expect(result.isSuccess()).toBe(true);
    });
});

describe('Mapper interface', () => {
    it('toDomain convierte de persistencia a dominio correctamente', () => {
        const mapper = new UserMapper();
        const user = mapper.toDomain({ id: '1', name: 'Jean' });

        expect(user.getId()).toBe('1');
        expect(user.getName()).toBe('Jean');
    });

    it('toPersistence convierte de dominio a persistencia correctamente', () => {
        const mapper = new UserMapper();
        const user = UserDomainExample.create('1', 'Jean');
        const persisted = mapper.toPersistence(user);

        expect(persisted).toEqual({ id: '1', name: 'Jean' });
    });
});