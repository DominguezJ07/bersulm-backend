export class Raffle {
  constructor(props) {
    this._id = props._id;
    this.month = props.month;
    this.status = props.status || 'active';
    this.isTest = props.isTest || false;
    this.raffleDate = props.raffleDate;
    this.winnerId = props.winnerId || null;
    this.winner = props.winner || null;
    this.draw = props.draw || null;
    this.cancelledAt = props.cancelledAt || null;
    this.cancelReason = props.cancelReason || null;
    this.prize = props.prize || null;
    this.participants = props.participants || [];
    this.manualParticipants = props.manualParticipants || [];
    this.createdAt = props.createdAt || new Date();
  }

  static create(props) {
    return new Raffle({
      ...props,
      status: props.status || 'active',
      isTest: props.isTest || false,
      participants: props.participants || [],
      manualParticipants: props.manualParticipants || [],
      createdAt: new Date()
    });
  }
}
