import reference from '../data/reputation-quest-rewards.json';
import type {ReputationQuestRewardReference} from './reputation-quest-rewards';
/** Static, pinned reference; no database writes or network requests. */
export const reputationQuestRewards:ReputationQuestRewardReference=reference;
