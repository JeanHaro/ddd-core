# @jeanharo98/ddd-core

Domain-Driven Design building blocks for TypeScript — `Result`, `ValueObject`, `Entity`, `AggregateRoot`, `DomainEvent`, and `Guard`. Zero dependencies, framework-agnostic.

```typescript
import { ValueObject, Entity, AggregateRoot, Result, Guard, DomainEvent } from '@jeanharo98/ddd-core';

class Email extends ValueObject<string> {
    private constructor(value: string) { super(value); }

    static create(value: string): Result<Email> {
        const guard = Guard.againstEmpty(value, 'email');
        if (guard.isFailure()) return Result.fail(guard.getError());

        if (!value.includes('@')) return Result.fail('Email inválido');
        return Result.ok(new Email(value.toLowerCase()));
    }
}
```

---

## 🎯 Why this exists

Prisma and TypeORM push a data-first design by default — your classes mirror your database tables, and business logic ends up scattered across services that depend on ORM entities. **Domain-Driven Design** asks for the opposite: model the domain first, in pure code with no framework dependencies, and treat persistence as an infrastructure detail that plugs in later.

`ddd-core` provides the foundational building blocks so you don't reimplement `Result`, `ValueObject`, or `Entity` from scratch in every project — without locking you into NestJS, Express, or any specific framework.

```
Your domain layer:
  Pure TypeScript, zero framework dependencies
  Uses ddd-core's base classes
  Testable without a database, without HTTP, without anything external

Your infrastructure layer (separate):
  Prisma/TypeORM implementations of your repository interfaces
  Maps your domain entities to/from the database
```

---

## 📦 Installation

```bash
npm install @jeanharo98/ddd-core
# or
pnpm add @jeanharo98/ddd-core
```

---

## 🧱 Building Blocks

### `Result<T, E>` — Domain errors without exceptions

```typescript
class Price extends ValueObject<number> {
    static create(amount: number): Result<Price> {
        if (amount < 0) return Result.fail('El precio no puede ser negativo');
        return Result.ok(new Price(amount));
    }
}

const result = Price.create(-10);
if (result.isFailure()) {
    console.log(result.getError()); // 'El precio no puede ser negativo'
}
```

| Method | Description |
|--------|-------------|
| `Result.ok(value?)` | Creates a successful result |
| `Result.fail(error)` | Creates a failed result |
| `.isSuccess()` | Returns `true` if successful |
| `.isFailure()` | Returns `true` if failed |
| `.getValue()` | Returns the value — throws if called on a failed result |
| `.getError()` | Returns the error — throws if called on a successful result |

---

### `ValueObject<T>` — Immutable, identity by value

A Value Object has no ID — its identity **is** its value. Two Value Objects with the same value are equal.

```typescript
class Email extends ValueObject<string> {
    private constructor(value: string) { super(value); }

    static create(value: string): Result<Email> {
        if (!value.includes('@')) return Result.fail('Email inválido');
        return Result.ok(new Email(value.toLowerCase()));
    }
}

const e1 = Email.create('jean@gmail.com').getValue();
const e2 = Email.create('jean@gmail.com').getValue();
e1.equals(e2);    // → true — same value
e1.getValue();    // → 'jean@gmail.com'
e1.toString();    // → 'jean@gmail.com'
```

| Method | Description |
|--------|-------------|
| `getValue()` | Returns the internal value |
| `equals(other)` | Compares by value (uses `JSON.stringify`) |
| `toString()` | String representation |

---

### `Entity<TId>` — Identity by ID, mutable

An Entity has a unique ID that never changes. Two entities with the same ID are considered the same entity, even if their other properties differ.

```typescript
class User extends Entity<string> {
    private constructor(id: string, private name: string) { super(id); }

    static create(id: string, name: string): Result<User> {
        if (!name) return Result.fail('El nombre no puede estar vacío');
        return Result.ok(new User(id, name));
    }

    getName(): string { return this.name; }

    changeName(newName: string): Result<void> {
        if (!newName) return Result.fail('El nombre no puede estar vacío');
        this.name = newName;
        return Result.ok();
    }
}

const user1 = User.create('123', 'Jean').getValue();
const user2 = User.create('123', 'Jean Haro').getValue();
user1.equals(user2); // → true — same ID, same entity
```

| Method | Description |
|--------|-------------|
| `getId()` | Returns the entity's ID |
| `equals(other)` | Compares by ID |

---

### `AggregateRoot<TId>` — Entity + Domain Events

The entry point for modifying everything within an aggregate. Extends `Entity` and adds the ability to record domain events.

```typescript
class OrderConfirmedEvent extends DomainEvent {
    constructor(public readonly orderId: string) { super(); }
    getEventName(): string { return 'OrderConfirmed'; }
}

class Order extends AggregateRoot<string> {
    private status: 'pending' | 'confirmed' = 'pending';

    confirm(): Result<void> {
        if (this.status !== 'pending') {
            return Result.fail('Solo se puede confirmar una orden pendiente');
        }
        this.status = 'confirmed';
        this.addDomainEvent(new OrderConfirmedEvent(this.getId()));
        return Result.ok();
    }
}

const order = Order.create('order-1').getValue();
order.confirm();

const events = order.getDomainEvents();
// [OrderConfirmedEvent { orderId: 'order-1', occurredAt: Date }]

order.clearEvents(); // call after publishing events, to avoid re-processing them
```

| Method | Description |
|--------|-------------|
| `addDomainEvent(event)` *(protected)* | Records a domain event |
| `getDomainEvents()` | Returns all recorded events |
| `clearEvents()` | Clears the recorded events |

---

### `DomainEvent` — Base class for domain events

```typescript
class UserEmailChangedEvent extends DomainEvent {
    constructor(
        public readonly userId: string,
        public readonly newEmail: string
    ) {
        super();
    }

    getEventName(): string {
        return 'UserEmailChanged';
    }
}
```

| Property/Method | Description |
|------------------|-------------|
| `occurredAt` | `Date` set automatically on construction |
| `getEventName()` *(abstract)* | Must be implemented — returns the event's name |

---

### `Guard` — Generic validation utilities

`Guard` covers the validations common to *any* domain. Domain-specific rules (email format, business invariants) stay in your own Value Objects/Entities — `Guard` is for the generic, repetitive checks.

```typescript
Guard.againstNullOrUndefined(value, 'name');
Guard.againstEmpty(value, 'name');
Guard.againstNegative(amount, 'price');
Guard.inRange(age, 0, 120, 'age');
Guard.againstMinLength(password, 8, 'password');
Guard.againstMaxLength(username, 20, 'username');
Guard.againstZero(quantity, 'quantity');
Guard.isOneOf(status, ['pending', 'confirmed', 'cancelled'], 'status');
```

| Method | Description |
|--------|-------------|
| `againstNullOrUndefined<T>(value, name)` | Fails if `value` is `null` or `undefined` |
| `againstEmpty(value, name)` | Fails if `value` is an empty/whitespace string |
| `againstNegative(value, name)` | Fails if `value` is negative |
| `inRange(value, min, max, name)` | Fails if `value` is outside `[min, max]` |
| `againstMinLength(value, min, name)` | Fails if `value.length < min` |
| `againstMaxLength(value, max, name)` | Fails if `value.length > max` |
| `againstZero(value, name)` | Fails if `value === 0` |
| `isOneOf<T>(value, allowedValues, name)` | Fails if `value` is not in `allowedValues` |

All methods return a `Result<void>` — combine them with early returns in your factory methods:

```typescript
static create(name: string, age: number): Result<Person> {
    const nameGuard = Guard.againstEmpty(name, 'name');
    if (nameGuard.isFailure()) return Result.fail(nameGuard.getError());

    const ageGuard = Guard.inRange(age, 0, 120, 'age');
    if (ageGuard.isFailure()) return Result.fail(ageGuard.getError());

    return Result.ok(new Person(name, age));
}
```

---

### `Mapper<Domain, Persistence>` — Interface for domain ↔ persistence conversion

Your domain entities should never know about Prisma, TypeORM, or any database model. `Mapper` is the standard interface that forces this separation explicitly — implement it in your infrastructure layer, never in the domain.

```typescript
interface OrderPrismaModel {
    id: string;
    status: string;
    lines: { productId: string; quantity: number }[];
}

class OrderMapper implements Mapper<Order, OrderPrismaModel> {
    toDomain(persistence: OrderPrismaModel): Order {
        // Reconstructs the domain entity from the database row
        return Order.reconstitute(
            OrderId.create(persistence.id).getValue(),
            persistence.status as OrderStatus,
            persistence.lines
        );
    }

    toPersistence(domain: Order): OrderPrismaModel {
        // Converts the domain entity into what Prisma expects
        return {
            id: domain.getId().getValue(),
            status: domain.getStatus(),
            lines: domain.getLines().map(l => ({
                productId: l.getProduct().getId().getValue(),
                quantity: l.getQuantity()
            }))
        };
    }
}

// Used inside your Repository implementation:
class PrismaOrderRepository implements IOrderRepository {
    private mapper = new OrderMapper();

    async findById(id: OrderId): Promise<Order | null> {
        const row = await prisma.order.findUnique({ where: { id: id.getValue() } });
        return row ? this.mapper.toDomain(row) : null;
    }

    async save(order: Order): Promise<void> {
        const data = this.mapper.toPersistence(order);
        await prisma.order.upsert({ where: { id: data.id }, create: data, update: data });
    }
}
```

| Method | Description |
|--------|-------------|
| `toDomain(persistence)` | Converts a persistence model into a domain entity |
| `toPersistence(domain)` | Converts a domain entity into a persistence model |

```typescript
import { ValueObject, Entity, AggregateRoot, Result, Guard, DomainEvent } from '@jeanharo98/ddd-core';

// Value Objects
class ProductId extends ValueObject<string> {
    private constructor(value: string) { super(value); }
    static create(value: string): Result<ProductId> {
        const guard = Guard.againstEmpty(value, 'productId');
        if (guard.isFailure()) return Result.fail(guard.getError());
        return Result.ok(new ProductId(value));
    }
}

class Price extends ValueObject<{ amount: number; currency: string }> {
    private constructor(props: { amount: number; currency: string }) { super(props); }
    static create(amount: number, currency: string): Result<Price> {
        const guard = Guard.againstNegative(amount, 'amount');
        if (guard.isFailure()) return Result.fail(guard.getError());
        return Result.ok(new Price({ amount, currency }));
    }
    getAmount(): number { return this.value.amount; }
}

// Entity
class Product extends Entity<ProductId> {
    private constructor(id: ProductId, private name: string, private price: Price, private stock: number) {
        super(id);
    }
    static create(id: ProductId, name: string, price: Price, stock: number): Result<Product> {
        const guard = Guard.againstEmpty(name, 'name');
        if (guard.isFailure()) return Result.fail(guard.getError());
        return Result.ok(new Product(id, name, price, stock));
    }
    removeStock(quantity: number): Result<void> {
        if (this.stock < quantity) return Result.fail('Stock insuficiente');
        this.stock -= quantity;
        return Result.ok();
    }
}

// Domain Event
class OrderConfirmedEvent extends DomainEvent {
    constructor(public readonly orderId: string) { super(); }
    getEventName(): string { return 'OrderConfirmed'; }
}

// Aggregate Root
class Order extends AggregateRoot<string> {
    private status: 'pending' | 'confirmed' = 'pending';
    confirm(): Result<void> {
        const guard = Guard.isOneOf(this.status, ['pending'], 'status');
        if (guard.isFailure()) return Result.fail('Solo se puede confirmar una orden pendiente');
        this.status = 'confirmed';
        this.addDomainEvent(new OrderConfirmedEvent(this.getId()));
        return Result.ok();
    }
}
```

---

## 🏭 Where this fits in a full architecture

```
Presentation (Controllers, NestJS/Express)
  ↓ calls
Application (Use Cases — orchestrate domain, no business logic)
  ↓ uses
Domain (Entities, Value Objects, Aggregates — built with ddd-core)
  ↓ persists via
Infrastructure (Prisma/TypeORM Repository implementations)
  ↓ connects to
PostgreSQL / MySQL
```

The domain layer built with `ddd-core` has **zero dependencies** on Prisma, TypeORM, NestJS, or Express — you can test it entirely without a database, an HTTP server, or any external system.

---

## 📋 API Reference

| Export | Type | Description |
|--------|------|--------------|
| `Result<T, E = string>` | class | Success/failure container for domain operations |
| `ValueObject<T>` | abstract class | Base for immutable, value-identity objects |
| `Entity<TId>` | abstract class | Base for mutable, ID-identity objects |
| `AggregateRoot<TId>` | abstract class | `Entity` + domain event recording |
| `DomainEvent` | abstract class | Base for domain events |
| `Guard` | class | Static generic validation utilities |
| `Mapper<Domain, Persistence>` | interface | Contract for converting between domain entities and persistence models |

---

## 📄 License

MIT