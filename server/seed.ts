import { hashPassword } from './auth.ts';
import {
  createAdvancedDifficultySeedQuestions,
  createMultiSubjectSeedAnswers,
  createMultiSubjectSeedSessions,
  createSeedDatabase as createSharedSeedDatabase,
  type DatabaseSchema,
  type StoredQuestion,
  type StoredUser,
} from '../src/data/grade7SeedData.ts';

export type { DatabaseSchema, StoredQuestion, StoredUser };
export {
  createAdvancedDifficultySeedQuestions,
  createMultiSubjectSeedAnswers,
  createMultiSubjectSeedSessions,
};

export function createSeedDatabase(): DatabaseSchema {
  return createSharedSeedDatabase(hashPassword);
}
