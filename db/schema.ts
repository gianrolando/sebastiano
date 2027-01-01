import {sqliteTable,text,integer} from 'drizzle-orm/sqlite-core';
// No message text, report, participant names, identity, email or IP is stored here.
export const analysisReceipts=sqliteTable('analysis_receipts',{
 id:text('id').primaryKey(),relationship:text('relationship').notNull(),createdAt:integer('created_at').notNull()
});
export const reportFeedback=sqliteTable('report_feedback',{
 analysisId:text('analysis_id').primaryKey().references(()=>analysisReceipts.id),rating:integer('rating').notNull(),lessonKeys:text('lesson_keys').notNull(),createdAt:integer('created_at').notNull()
});
export const learnedLessons=sqliteTable('learned_lessons',{
 id:text('id').primaryKey(),relationship:text('relationship').notNull(),lessonKey:text('lesson_key').notNull(),votes:integer('votes').notNull(),updatedAt:integer('updated_at').notNull()
});
export const experienceCases=sqliteTable('experience_cases',{
 analysisId:text('analysis_id').primaryKey().references(()=>analysisReceipts.id),relationship:text('relationship').notNull(),pattern:text('pattern').notNull(),observation:text('observation').notNull(),interpretation:text('interpretation').notNull(),alternative:text('alternative').notNull(),lesson:text('lesson').notNull(),evidenceCount:integer('evidence_count').notNull(),state:text('state').notNull(),createdAt:integer('created_at').notNull()
});
// Administrative authentication is separate from analysis content.
export const adminConfig=sqliteTable('admin_config',{key:text('key').primaryKey(),value:text('value').notNull()});
export const adminSessions=sqliteTable('admin_sessions',{tokenHash:text('token_hash').primaryKey(),principalHash:text('principal_hash').notNull(),expiresAt:integer('expires_at').notNull()});
export const adminAttempts=sqliteTable('admin_attempts',{bucket:text('bucket').primaryKey(),attempts:integer('attempts').notNull(),expiresAt:integer('expires_at').notNull()});
export const culturalCases=sqliteTable('cultural_cases',{
 id:text('id').primaryKey(),analysisId:text('analysis_id').notNull().references(()=>analysisReceipts.id),relationship:text('relationship').notNull(),placeKey:text('place_key').notNull(),behavior:text('behavior').notNull(),register:text('register').notNull(),interpretation:text('interpretation').notNull(),alternative:text('alternative').notNull(),humor:text('humor').notNull(),caution:text('caution').notNull(),evidenceCount:integer('evidence_count').notNull(),state:text('state').notNull(),createdAt:integer('created_at').notNull(),reviewedAt:integer('reviewed_at')
});
// Beta allowance: request tokens and technical state only, never chat content.
export const betaUploads=sqliteTable('beta_uploads',{
 requestId:text('request_id').primaryKey(),state:text('state',{enum:['reserved','completed']}).notNull(),createdAt:integer('created_at').notNull(),expiresAt:integer('expires_at').notNull()
});
