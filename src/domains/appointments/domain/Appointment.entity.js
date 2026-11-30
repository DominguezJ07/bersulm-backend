/**
 * @typedef {Object} AppointmentProps
 * @property {string} [_id]
 * @property {string} userId
 * @property {string} serviceId
 * @property {{ _id: string, name: string, category?: string, durationMin?: number } | null} [service]
 * @property {string} date - Format YYYY-MM-DD
 * @property {string} time - Format HH:mm
 * @property {number} [durationMin]
 * @property {string[]} [occupiedSlots]
 * @property {'pending' | 'confirmed' | 'cancelled' | 'completed'} [status]
 * @property {string} [notes]
 * @property {number} totalPrice
 * @property {number} [originalPrice]
 * @property {number} [discountPercent]
 * @property {'birthday' | null} [discountReason]
 * @property {number | null} [birthdayDiscountYear]
 * @property {Date} [createdAt]
 * @property {Date} [cancelledAt]
 * @property {string} [cancelReason]
 * @property {number | null} [leaguePointsAwarded]
 * @property {boolean} [loyaltyVisitAdded]
 */

export class Appointment {
  /**
   * @param {AppointmentProps} props
   */
  constructor(props) {
    this._id = props._id;
    this.userId = props.userId;
    this.serviceId = props.serviceId;
    this.service = props.service || null;
    this.date = props.date;
    this.time = props.time;
    this.durationMin = props.durationMin;
    this.occupiedSlots = props.occupiedSlots;
    this.status = props.status || 'pending';
    this.notes = props.notes || '';
    this.totalPrice = props.totalPrice;
    this.originalPrice = props.originalPrice !== undefined ? props.originalPrice : props.totalPrice;
    this.discountPercent = props.discountPercent || 0;
    this.discountReason = props.discountReason || null;
    this.birthdayDiscountYear = props.birthdayDiscountYear || null;
    this.createdAt = props.createdAt || new Date();
    this.cancelledAt = props.cancelledAt;
    this.cancelReason = props.cancelReason;
    this.leaguePointsAwarded = props.leaguePointsAwarded !== undefined ? props.leaguePointsAwarded : null;
    this.loyaltyVisitAdded = props.loyaltyVisitAdded !== undefined ? Boolean(props.loyaltyVisitAdded) : false;
  }

  /**
   * @param {Omit<AppointmentProps, '_id' | 'createdAt' | 'status'>} props
   * @returns {Appointment}
   */
  static create(props) {
    return new Appointment({
      ...props,
      status: 'pending',
      leaguePointsAwarded: null,
      loyaltyVisitAdded: false,
      createdAt: new Date()
    });
  }
}
