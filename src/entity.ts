export abstract class Entity<TId> {
    protected constructor(
        protected readonly id: TId
    ) {}

    getId(): TId {
        return this.id;
    }

    equals ( other: Entity<TId> ): boolean {
        return JSON.stringify(other.getId()) === JSON.stringify(this.getId());
    }
}