import { MongoUserRepository } from '../../domains/auth/infrastructure/MongoUserRepository.js';
import { SendTestPushUseCase } from '../../domains/notifications/application/SendTestPushUseCase.js';
import FirebaseService from './firebase/FirebaseService.js';
import { MongoLoginAttemptRepository } from '../../domains/auth/infrastructure/MongoLoginAttemptRepository.js';
import { MongoMemberCodeGenerator } from '../../domains/auth/infrastructure/MongoMemberCodeGenerator.js';
import { MongoAppointmentRepository } from '../../domains/appointments/infrastructure/MongoAppointmentRepository.js';
import { MongoServiceRepository } from '../../domains/services/infrastructure/MongoServiceRepository.js';
import { MongoLoyaltyRepository } from '../../domains/loyalty/infrastructure/MongoLoyaltyRepository.js';
import { MongoRewardRepository } from '../../domains/rewards/infrastructure/MongoRewardRepository.js';
import { MongoRaffleRepository } from '../../domains/raffles/infrastructure/MongoRaffleRepository.js';
import { MongoGalleryRepository } from '../../domains/gallery/infrastructure/MongoGalleryRepository.js';
import { MongoAppearanceRepository } from '../../domains/appearance/infrastructure/MongoAppearanceRepository.js';
import { MongoReviewRepository } from '../../domains/reviews/infrastructure/MongoReviewRepository.js';
import { MongoLeagueEntryRepository } from '../../domains/league/infrastructure/MongoLeagueEntryRepository.js';
import { MongoLeagueStandingRepository } from '../../domains/league/infrastructure/MongoLeagueStandingRepository.js';
import { MongoLeagueProductRepository } from '../../domains/league/infrastructure/MongoLeagueProductRepository.js';
import { MongoLeagueSeasonRepository } from '../../domains/league/infrastructure/MongoLeagueSeasonRepository.js';
import { createImageStorage } from './media/createImageStorage.js';
import env from '../../config/env.js';

import { RegisterUseCase } from '../../domains/auth/application/RegisterUseCase.js';
import { EnsureMemberCodeUseCase } from '../../domains/auth/application/EnsureMemberCodeUseCase.js';
import { LoginUseCase } from '../../domains/auth/application/LoginUseCase.js';
import { SearchUsersUseCase } from '../../domains/auth/application/SearchUsersUseCase.js';
import { SetBirthdayUseCase } from '../../domains/auth/application/SetBirthdayUseCase.js';
import { GetCurrentUserUseCase } from '../../domains/auth/application/GetCurrentUserUseCase.js';
import { ListClientsUseCase } from '../../domains/auth/application/admin/ListClientsUseCase.js';
import { GetClientsSummaryUseCase } from '../../domains/auth/application/admin/GetClientsSummaryUseCase.js';
import { GetClientDetailUseCase } from '../../domains/auth/application/admin/GetClientDetailUseCase.js';
import { SetClientStatusUseCase } from '../../domains/auth/application/admin/SetClientStatusUseCase.js';
import { BackfillMemberCodesUseCase } from '../../domains/auth/application/admin/BackfillMemberCodesUseCase.js';

import { CreateAppointmentUseCase } from '../../domains/appointments/application/CreateAppointmentUseCase.js';
import { GetAvailableSlotsUseCase } from '../../domains/appointments/application/GetAvailableSlotsUseCase.js';
import { CancelAppointmentUseCase } from '../../domains/appointments/application/CancelAppointmentUseCase.js';
import { GetUserAppointmentsUseCase } from '../../domains/appointments/application/GetUserAppointmentsUseCase.js';
import { GetAppointmentStatsUseCase } from '../../domains/appointments/application/GetAppointmentStatsUseCase.js';
import { GetAllAppointmentsUseCase } from '../../domains/appointments/application/GetAllAppointmentsUseCase.js';
import { UpdateAppointmentStatusUseCase } from '../../domains/appointments/application/UpdateAppointmentStatusUseCase.js';
import { AppointmentPricingService } from '../../domains/appointments/application/AppointmentPricingService.js';
import { QuoteAppointmentUseCase } from '../../domains/appointments/application/QuoteAppointmentUseCase.js';
import { GetBirthdayPerkUseCase } from '../../domains/appointments/application/GetBirthdayPerkUseCase.js';
import { GetBookingLimitUseCase } from '../../domains/appointments/application/GetBookingLimitUseCase.js';

import { CreateServiceUseCase } from '../../domains/services/application/CreateServiceUseCase.js';
import { GetServicesUseCase } from '../../domains/services/application/GetServicesUseCase.js';
import { UpdateServiceUseCase } from '../../domains/services/application/UpdateServiceUseCase.js';
import { UpdateServiceLeaguePointsUseCase } from '../../domains/services/application/UpdateServiceLeaguePointsUseCase.js';

import { GetLoyaltyCardUseCase } from '../../domains/loyalty/application/GetLoyaltyCardUseCase.js';
import { AddVisitUseCase } from '../../domains/loyalty/application/AddVisitUseCase.js';
import { SpinCardUseCase } from '../../domains/loyalty/application/SpinCardUseCase.js';
import { InitMinigameUseCase } from '../../domains/loyalty/application/InitMinigameUseCase.js';
import { RevealCardUseCase } from '../../domains/loyalty/application/RevealCardUseCase.js';
import { UseRewardUseCase } from '../../domains/loyalty/application/UseRewardUseCase.js';

import { GetCurrentRaffleUseCase } from '../../domains/raffles/application/GetCurrentRaffleUseCase.js';
import { GetNextRaffleUseCase } from '../../domains/raffles/application/GetNextRaffleUseCase.js';
import { GetRaffleHistoryUseCase } from '../../domains/raffles/application/GetRaffleHistoryUseCase.js';
import { SpinRaffleUseCase } from '../../domains/raffles/application/SpinRaffleUseCase.js';
import { CreateRaffleUseCase } from '../../domains/raffles/application/CreateRaffleUseCase.js';
import { UpdateRaffleUseCase } from '../../domains/raffles/application/UpdateRaffleUseCase.js';
import { ExtendRaffleUseCase } from '../../domains/raffles/application/ExtendRaffleUseCase.js';
import { CancelRaffleUseCase } from '../../domains/raffles/application/CancelRaffleUseCase.js';
import { DeleteRaffleUseCase } from '../../domains/raffles/application/DeleteRaffleUseCase.js';
import { MongoRosterRepository } from '../../domains/raffles/infrastructure/MongoRosterRepository.js';
import { ListRosterUseCase } from '../../domains/raffles/application/ListRosterUseCase.js';
import { AddRosterParticipantsUseCase } from '../../domains/raffles/application/AddRosterParticipantsUseCase.js';
import { UpdateRosterParticipantUseCase } from '../../domains/raffles/application/UpdateRosterParticipantUseCase.js';
import { DeleteRosterParticipantUseCase } from '../../domains/raffles/application/DeleteRosterParticipantUseCase.js';
import { GetAdminRafflesUseCase } from '../../domains/raffles/application/GetAdminRafflesUseCase.js';
import { GetAdminRaffleUseCase } from '../../domains/raffles/application/GetAdminRaffleUseCase.js';

import { CreateRewardUseCase } from '../../domains/rewards/application/CreateRewardUseCase.js';
import { GetRewardsUseCase } from '../../domains/rewards/application/GetRewardsUseCase.js';

import { CreateGalleryItemUseCase } from '../../domains/gallery/application/CreateGalleryItemUseCase.js';
import { DeleteGalleryItemUseCase } from '../../domains/gallery/application/DeleteGalleryItemUseCase.js';
import { GetGalleryUseCase } from '../../domains/gallery/application/GetGalleryUseCase.js';

import { GetActiveThemeUseCase } from '../../domains/appearance/application/GetActiveThemeUseCase.js';
import { ListThemesUseCase } from '../../domains/appearance/application/ListThemesUseCase.js';
import { SetManualThemeUseCase } from '../../domains/appearance/application/SetManualThemeUseCase.js';
import { ClearManualThemeUseCase } from '../../domains/appearance/application/ClearManualThemeUseCase.js';
import { ListSchedulesUseCase } from '../../domains/appearance/application/ListSchedulesUseCase.js';
import { CreateScheduleUseCase } from '../../domains/appearance/application/CreateScheduleUseCase.js';
import { DeleteScheduleUseCase } from '../../domains/appearance/application/DeleteScheduleUseCase.js';
import { CreateSuggestedSchedulesUseCase } from '../../domains/appearance/application/CreateSuggestedSchedulesUseCase.js';

import { CreateReviewUseCase } from '../../domains/reviews/application/CreateReviewUseCase.js';
import { GetApprovedReviewsUseCase } from '../../domains/reviews/application/GetApprovedReviewsUseCase.js';
import { GetPendingReviewsUseCase } from '../../domains/reviews/application/GetPendingReviewsUseCase.js';
import { ApproveReviewUseCase } from '../../domains/reviews/application/ApproveReviewUseCase.js';
import { DeleteReviewUseCase } from '../../domains/reviews/application/DeleteReviewUseCase.js';

import { AwardAppointmentPointsUseCase } from '../../domains/league/application/AwardAppointmentPointsUseCase.js';
import { AddManualPointsUseCase } from '../../domains/league/application/AddManualPointsUseCase.js';
import { GetCurrentLeagueUseCase } from '../../domains/league/application/GetCurrentLeagueUseCase.js';
import { GetMyEntriesUseCase } from '../../domains/league/application/GetMyEntriesUseCase.js';
import { ListLeagueProductsUseCase } from '../../domains/league/application/ListLeagueProductsUseCase.js';
import { GetLeagueProductImageUseCase } from '../../domains/league/application/GetLeagueProductImageUseCase.js';
import { CreateLeagueProductUseCase } from '../../domains/league/application/CreateLeagueProductUseCase.js';
import { UpdateLeagueProductUseCase } from '../../domains/league/application/UpdateLeagueProductUseCase.js';
import { DeleteLeagueProductUseCase } from '../../domains/league/application/DeleteLeagueProductUseCase.js';
import { GetSeasonUseCase } from '../../domains/league/application/GetSeasonUseCase.js';
import { SetSeasonPrizesUseCase } from '../../domains/league/application/SetSeasonPrizesUseCase.js';
import { CloseSeasonUseCase } from '../../domains/league/application/CloseSeasonUseCase.js';
import { ReopenSeasonUseCase } from '../../domains/league/application/ReopenSeasonUseCase.js';
import { RevertEntryUseCase } from '../../domains/league/application/RevertEntryUseCase.js';
import { RecalculateStandingsUseCase } from '../../domains/league/application/RecalculateStandingsUseCase.js';
import { GetAdminStandingsUseCase } from '../../domains/league/application/GetAdminStandingsUseCase.js';
import { ListEntriesUseCase } from '../../domains/league/application/ListEntriesUseCase.js';
import { GetLastClosedSeasonUseCase } from '../../domains/league/application/GetLastClosedSeasonUseCase.js';
import { notifyLeagueUpdate } from './socket/SocketManager.js';

import { setUserStatusCache, invalidateUserStatusCache } from '../middlewares/auth.middleware.js';

import BcryptService from './bcrypt/BcryptService.js';
import JwtService from './jwt/JwtService.js';

const userStatusCacheAdapter = {
  set: (userId, isActive) => setUserStatusCache(userId, isActive),
  invalidate: (userId) => invalidateUserStatusCache(userId)
};

const _cache = {};

function singleton(key, factory) {
  if (!_cache[key]) _cache[key] = factory();
  return _cache[key];
}

export const repos = {
  user: () => singleton('userRepo', () => new MongoUserRepository()),
  loginAttempt: () => singleton('loginAttemptRepo', () => new MongoLoginAttemptRepository()),
  memberCodeGenerator: () => singleton('memberCodeGenerator', () => new MongoMemberCodeGenerator()),
  appointment: () => singleton('appointmentRepo', () => new MongoAppointmentRepository()),
  service: () => singleton('serviceRepo', () => new MongoServiceRepository()),
  loyalty: () => singleton('loyaltyRepo', () => new MongoLoyaltyRepository()),
  reward: () => singleton('rewardRepo', () => new MongoRewardRepository()),
  raffle: () => singleton('raffleRepo', () => new MongoRaffleRepository()),
  roster: () => singleton('rosterRepo', () => new MongoRosterRepository()),
  gallery: () => singleton('galleryRepo', () => new MongoGalleryRepository()),
  appearance: () => singleton('appearanceRepo', () => new MongoAppearanceRepository()),
  review: () => singleton('reviewRepo', () => new MongoReviewRepository()),
  leagueEntry: () => singleton('leagueEntryRepo', () => new MongoLeagueEntryRepository()),
  leagueStanding: () => singleton('leagueStandingRepo', () => new MongoLeagueStandingRepository()),
  leagueProduct: () => singleton('leagueProductRepo', () => new MongoLeagueProductRepository()),
  leagueSeason: () => singleton('leagueSeasonRepo', () => new MongoLeagueSeasonRepository())
};

export const services = {
  imageStorage: () => singleton('imageStorage', () => createImageStorage(env))
};

const pricingService = singleton(
  'pricingService',
  () =>
    new AppointmentPricingService({
      userRepository: repos.user(),
      serviceRepository: repos.service(),
      appointmentRepository: repos.appointment()
    })
);

export const useCases = {
  notifications: {
    sendTestPush: () => singleton('sendTestPushUC', () => new SendTestPushUseCase(repos.user(), FirebaseService))
  },
  auth: {
    register: () =>
      singleton('registerUC', () => new RegisterUseCase(repos.user(), BcryptService, repos.memberCodeGenerator())),
    ensureMemberCode: () =>
      singleton('ensureMemberCodeUC', () => new EnsureMemberCodeUseCase(repos.user(), repos.memberCodeGenerator())),
    login: () =>
      singleton(
        'loginUC',
        () =>
          new LoginUseCase(
            repos.user(),
            JwtService,
            BcryptService,
            useCases.auth.ensureMemberCode(),
            repos.loginAttempt()
          )
      ),
    searchUsers: () => singleton('searchUsersUC', () => new SearchUsersUseCase(repos.user())),
    setBirthday: () => singleton('setBirthdayUC', () => new SetBirthdayUseCase(repos.user())),
    getCurrentUser: () =>
      singleton('getCurrentUserUC', () => new GetCurrentUserUseCase(repos.user(), useCases.auth.ensureMemberCode())),
    listClients: () =>
      singleton('listClientsUC', () => new ListClientsUseCase(repos.user(), repos.appointment(), repos.loyalty())),
    getClientsSummary: () =>
      singleton('getClientsSummaryUC', () => new GetClientsSummaryUseCase(repos.user(), repos.appointment())),
    getClientDetail: () =>
      singleton(
        'getClientDetailUC',
        () =>
          new GetClientDetailUseCase(
            repos.user(),
            repos.appointment(),
            repos.loyalty(),
            repos.roster(),
            repos.raffle(),
            repos.review()
          )
      ),
    setClientStatus: () =>
      singleton('setClientStatusUC', () => new SetClientStatusUseCase(repos.user(), userStatusCacheAdapter)),
    backfillMemberCodes: () =>
      singleton(
        'backfillMemberCodesUC',
        () => new BackfillMemberCodesUseCase(repos.user(), repos.memberCodeGenerator())
      )
  },
  appointments: {
    create: () =>
      singleton(
        'createApptUC',
        () => new CreateAppointmentUseCase(repos.appointment(), repos.service(), pricingService)
      ),
    getSlots: () => singleton('getSlotsUC', () => new GetAvailableSlotsUseCase(repos.appointment())),
    cancel: () => singleton('cancelApptUC', () => new CancelAppointmentUseCase(repos.appointment())),
    getUserAppointments: () => singleton('getUserApptUC', () => new GetUserAppointmentsUseCase(repos.appointment())),
    getStats: () => singleton('getStatsUC', () => new GetAppointmentStatsUseCase(repos.appointment())),
    getAll: () => singleton('getAllApptUC', () => new GetAllAppointmentsUseCase(repos.appointment(), repos.user())),
    updateStatus: () =>
      singleton(
        'updateApptStatusUC',
        () =>
          new UpdateAppointmentStatusUseCase(
            repos.appointment(),
            useCases.loyalty.addVisit(),
            useCases.league.awardAppointmentPoints(),
            repos.service()
          )
      ),
    quote: () => singleton('quoteApptUC', () => new QuoteAppointmentUseCase(pricingService)),
    birthdayPerk: () =>
      singleton('birthdayPerkUC', () => new GetBirthdayPerkUseCase(repos.user(), repos.appointment())),
    bookingLimit: () => singleton('bookingLimitUC', () => new GetBookingLimitUseCase(repos.appointment()))
  },
  services: {
    create: () => singleton('createSvcUC', () => new CreateServiceUseCase(repos.service())),
    getAll: () => singleton('getSvcsUC', () => new GetServicesUseCase(repos.service())),
    update: () => singleton('updateSvcUC', () => new UpdateServiceUseCase(repos.service())),
    updateLeaguePoints: () =>
      singleton('updateSvcLeaguePointsUC', () => new UpdateServiceLeaguePointsUseCase(repos.service()))
  },
  loyalty: {
    getCard: () => singleton('getLoyaltyUC', () => new GetLoyaltyCardUseCase(repos.loyalty())),
    addVisit: () => singleton('addVisitUC', () => new AddVisitUseCase(repos.loyalty())),
    spinCard: () => singleton('spinCardUC', () => new SpinCardUseCase(repos.reward())),
    initMinigame: () => singleton('initMinigameUC', () => new InitMinigameUseCase(repos.loyalty(), repos.reward())),
    revealCard: () => singleton('revealCardUC', () => new RevealCardUseCase(repos.loyalty())),
    useReward: () => singleton('useRewardUC', () => new UseRewardUseCase(repos.loyalty()))
  },
  raffles: {
    getCurrent: () => singleton('getCurrentRaffleUC', () => new GetCurrentRaffleUseCase(repos.raffle())),
    getNext: () =>
      singleton(
        'getNextRaffleUC',
        () =>
          new GetNextRaffleUseCase(repos.raffle(), {
            offset: process.env.APP_TZ_OFFSET || '-05:00',
            hour: Number(process.env.RAFFLE_DEFAULT_HOUR ?? 19)
          })
      ),
    getHistory: () => singleton('getRaffleHistoryUC', () => new GetRaffleHistoryUseCase(repos.raffle())),
    create: () => singleton('createRaffleUC', () => new CreateRaffleUseCase(repos.raffle())),
    update: () => singleton('updateRaffleUC', () => new UpdateRaffleUseCase(repos.raffle())),
    extend: () => singleton('extendRaffleUC', () => new ExtendRaffleUseCase(repos.raffle())),
    cancel: () => singleton('cancelRaffleUC', () => new CancelRaffleUseCase(repos.raffle())),
    delete: () => singleton('deleteRaffleUC', () => new DeleteRaffleUseCase(repos.raffle())),
    listRoster: () => singleton('listRosterUC', () => new ListRosterUseCase(repos.roster())),
    addRosterParticipants: () =>
      singleton('addRosterParticipantsUC', () => new AddRosterParticipantsUseCase(repos.roster(), repos.user())),
    updateRosterParticipant: () =>
      singleton('updateRosterParticipantUC', () => new UpdateRosterParticipantUseCase(repos.roster())),
    deleteRosterParticipant: () =>
      singleton('deleteRosterParticipantUC', () => new DeleteRosterParticipantUseCase(repos.roster())),
    spin: () => singleton('spinRaffleUC', () => new SpinRaffleUseCase(repos.raffle(), repos.roster())),
    getAdminRaffles: () =>
      singleton('getAdminRafflesUC', () => new GetAdminRafflesUseCase(repos.raffle(), repos.roster())),
    getAdminRaffle: () => singleton('getAdminRaffleUC', () => new GetAdminRaffleUseCase(repos.raffle(), repos.roster()))
  },
  rewards: {
    create: () => singleton('createRewardUC', () => new CreateRewardUseCase(repos.reward())),
    getAll: () => singleton('getRewardsUC', () => new GetRewardsUseCase(repos.reward()))
  },
  gallery: {
    create: () => singleton('createGalleryUC', () => new CreateGalleryItemUseCase(repos.gallery())),
    delete: () => singleton('deleteGalleryUC', () => new DeleteGalleryItemUseCase(repos.gallery())),
    getAll: () => singleton('getGalleryUC', () => new GetGalleryUseCase(repos.gallery()))
  },
  appearance: {
    getActive: () => singleton('getActiveThemeUC', () => new GetActiveThemeUseCase(repos.appearance())),
    getActiveTheme: () => singleton('getActiveThemeUC', () => new GetActiveThemeUseCase(repos.appearance())),
    listThemes: () => singleton('listThemesUC', () => new ListThemesUseCase()),
    setManualTheme: () =>
      singleton(
        'setManualThemeUC',
        () => new SetManualThemeUseCase(repos.appearance(), useCases.appearance.getActive())
      ),
    clearManualTheme: () =>
      singleton(
        'clearManualThemeUC',
        () => new ClearManualThemeUseCase(repos.appearance(), useCases.appearance.getActive())
      ),
    listSchedules: () => singleton('listSchedulesUC', () => new ListSchedulesUseCase(repos.appearance())),
    createSchedule: () =>
      singleton(
        'createScheduleUC',
        () => new CreateScheduleUseCase(repos.appearance(), useCases.appearance.getActive())
      ),
    deleteSchedule: () =>
      singleton(
        'deleteScheduleUC',
        () => new DeleteScheduleUseCase(repos.appearance(), useCases.appearance.getActive())
      ),
    createSuggestedSchedules: () =>
      singleton(
        'createSuggestedSchedulesUC',
        () => new CreateSuggestedSchedulesUseCase(repos.appearance(), useCases.appearance.getActive())
      )
  },
  reviews: {
    create: () => singleton('createReviewUC', () => new CreateReviewUseCase(repos.review(), repos.appointment())),
    getApproved: () => singleton('getApprovedReviewsUC', () => new GetApprovedReviewsUseCase(repos.review())),
    getPending: () => singleton('getPendingReviewsUC', () => new GetPendingReviewsUseCase(repos.review())),
    approve: () => singleton('approveReviewUC', () => new ApproveReviewUseCase(repos.review())),
    delete: () => singleton('deleteReviewUC', () => new DeleteReviewUseCase(repos.review()))
  },
  league: {
    awardAppointmentPoints: () =>
      singleton(
        'awardAppointmentPointsUC',
        () =>
          new AwardAppointmentPointsUseCase(
            repos.leagueEntry(),
            repos.leagueStanding(),
            repos.user(),
            notifyLeagueUpdate,
            repos.leagueSeason()
          )
      ),
    addManualPoints: () =>
      singleton(
        'addManualPointsUC',
        () =>
          new AddManualPointsUseCase(
            repos.leagueEntry(),
            repos.leagueStanding(),
            repos.user(),
            notifyLeagueUpdate,
            repos.leagueProduct(),
            repos.leagueSeason()
          )
      ),
    getCurrent: () =>
      singleton('getCurrentLeagueUC', () => new GetCurrentLeagueUseCase(repos.leagueStanding(), repos.leagueSeason())),
    getMyEntries: () => singleton('getMyEntriesUC', () => new GetMyEntriesUseCase(repos.leagueEntry())),
    listProducts: () => singleton('listLeagueProductsUC', () => new ListLeagueProductsUseCase(repos.leagueProduct())),
    getProductImage: () =>
      singleton('getLeagueProductImageUC', () => new GetLeagueProductImageUseCase(repos.leagueProduct())),
    createProduct: () =>
      singleton(
        'createLeagueProductUC',
        () => new CreateLeagueProductUseCase(repos.leagueProduct(), services.imageStorage())
      ),
    updateProduct: () =>
      singleton(
        'updateLeagueProductUC',
        () => new UpdateLeagueProductUseCase(repos.leagueProduct(), services.imageStorage())
      ),
    deleteProduct: () =>
      singleton(
        'deleteLeagueProductUC',
        () => new DeleteLeagueProductUseCase(repos.leagueProduct(), services.imageStorage())
      ),
    getSeason: () => singleton('getSeasonUC', () => new GetSeasonUseCase(repos.leagueSeason())),
    setSeasonPrizes: () => singleton('setSeasonPrizesUC', () => new SetSeasonPrizesUseCase(repos.leagueSeason())),
    closeSeason: () =>
      singleton(
        'closeSeasonUC',
        () => new CloseSeasonUseCase(repos.leagueSeason(), repos.leagueStanding(), repos.user())
      ),
    revertEntry: () =>
      singleton(
        'revertEntryUC',
        () => new RevertEntryUseCase(repos.leagueEntry(), repos.leagueStanding(), notifyLeagueUpdate)
      ),
    recalculateStandings: () =>
      singleton(
        'recalculateStandingsUC',
        () => new RecalculateStandingsUseCase(repos.leagueEntry(), repos.leagueStanding())
      ),
    getAdminStandings: () =>
      singleton('getAdminStandingsUC', () => new GetAdminStandingsUseCase(repos.leagueStanding())),
    listEntries: () => singleton('listEntriesUC', () => new ListEntriesUseCase(repos.leagueEntry())),
    reopenSeason: () => singleton('reopenSeasonUC', () => new ReopenSeasonUseCase(repos.leagueSeason())),
    getLastClosedSeason: () =>
      singleton('getLastClosedSeasonUC', () => new GetLastClosedSeasonUseCase(repos.leagueSeason()))
  }
};
