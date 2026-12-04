export abstract class DomainEvent {
  readonly occurredAt = new Date();
  readonly eventId = crypto.randomUUID();
  abstract readonly eventName: string;
}
