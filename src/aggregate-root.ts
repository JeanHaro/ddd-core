import { Entity } from './entity';

import { DomainEvent } from './domain-event';

export abstract class AggregateRoot<TId> extends Entity<TId> {
    private _domainEvents: DomainEvent[] = [];

    protected addDomainEvent ( event: DomainEvent ): void {
        this._domainEvents.push(event);
    }

    getDomainEvents(): DomainEvent[] {
        return this._domainEvents;
    }

    clearEvents(): void {
        this._domainEvents = [];
    }
}