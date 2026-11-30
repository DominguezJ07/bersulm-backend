import pino from 'pino';
import { currentSeason, validatePoints } from '../domain/LeagueRules.js';
import { LeagueValidationError, LeagueUserNotEligible, InsufficientLeaguePoints } from '../domain/LeagueErrors.js';
import { NotFoundError, ConflictError } from '../../../shared/domain/DomainError.js';

const logger = pino({ name: 'league' });

export class AddManualPointsUseCase {
  /**
   * @param {import('../domain/ILeagueEntryRepository').ILeagueEntryRepository} leagueEntryRepository
   * @param {import('../domain/ILeagueStandingRepository').ILeagueStandingRepository} leagueStandingRepository
   * @param {import('../../auth/domain/IUserRepository').IUserRepository} userRepository
   * @param {Function} [socketNotifier]
   * @param {import('../domain/ILeagueProductRepository').ILeagueProductRepository} [leagueProductRepository]
   * @param {import('../domain/ILeagueSeasonRepository').ILeagueSeasonRepository} [leagueSeasonRepository]
   */
  constructor(
    leagueEntryRepository,
    leagueStandingRepository,
    userRepository,
    socketNotifier = null,
    leagueProductRepository = null,
    leagueSeasonRepository = null
  ) {
    this.leagueEntryRepository = leagueEntryRepository;
    this.leagueStandingRepository = leagueStandingRepository;
    this.userRepository = userRepository;
    this.socketNotifier = socketNotifier;
    this.leagueProductRepository = leagueProductRepository;
    this.leagueSeasonRepository = leagueSeasonRepository;
  }

  /**
   * @param {Object} params
   * @param {string} params.userId
   * @param {number} [params.points]
   * @param {'manual'|'product'} [params.source='manual']
   * @param {string} [params.productId]
   * @param {string} [params.label]
   * @param {string} [params.reason]
   * @param {string} [params.adminId]
   */
  async execute({ userId, points, source = 'manual', productId = null, label = null, reason = null, adminId = null }) {
    const season = currentSeason();

    // R6: Una temporada cerrada no acepta más puntos manuales
    if (this.leagueSeasonRepository) {
      const seasonDoc = await this.leagueSeasonRepository.findBySeason(season);
      if (seasonDoc && seasonDoc.status === 'closed') {
        logger.warn({ season, userId, adminId, source }, 'Liga cerrada: no se sumaron puntos');
        throw new ConflictError('La temporada está cerrada');
      }
    }

    let pts = Number(points);
    let finalLabel;

    // R4: Puntos por producto
    if (source === 'product') {
      if (!productId) {
        throw new LeagueValidationError('productId es obligatorio cuando source es product');
      }
      if (!this.leagueProductRepository) {
        throw new Error('leagueProductRepository no está configurado');
      }
      const product = await this.leagueProductRepository.findById(productId);
      if (!product) {
        throw new NotFoundError('Producto no encontrado');
      }
      if (product.isActive === false) {
        throw new LeagueValidationError('El producto no está disponible');
      }
      // Puntos y label se toman del producto (se ignora points del body)
      pts = product.points;
      finalLabel = `Compra: ${product.name}`;
    } else {
      // source: 'manual'
      if (!validatePoints(pts)) {
        throw new LeagueValidationError('Puntos inválidos (debe ser un entero entre -500 y 500, distinto de 0)');
      }

      if (!reason || typeof reason !== 'string' || reason.trim().length < 3 || reason.trim().length > 120) {
        throw new LeagueValidationError('reason es obligatorio (3–120 caracteres) cuando source es manual');
      }

      finalLabel = label || (reason ? reason.trim() : 'Ajuste manual');
    }

    // R5: Solo usuarios role 'client' y activos pueden recibir puntos
    const user = await this.userRepository.findById(userId);
    if (!user || user.role !== 'client' || user.isActive === false) {
      throw new LeagueUserNotEligible();
    }

    // R4: El total de la temporada nunca queda < 0
    const currentTotal = await this.leagueStandingRepository.getPoints(season, userId);
    if (pts < 0 && currentTotal + pts < 0) {
      throw new InsufficientLeaguePoints(currentTotal);
    }

    const entry = {
      userId,
      season,
      points: pts,
      source,
      productId: productId || null,
      label: finalLabel,
      reason: reason ? reason.trim() : null,
      adminId: adminId || null,
      createdAt: new Date()
    };

    const created = await this.leagueEntryRepository.create(entry);
    const updatedStanding = await this.leagueStandingRepository.increment(season, userId, pts, entry.createdAt);

    if (this.socketNotifier && updatedStanding) {
      this.socketNotifier(userId, { season, points: updatedStanding.points });
    }

    return {
      entry: created,
      currentPoints: updatedStanding ? updatedStanding.points : 0,
      season
    };
  }
}
