import type { QualificationDto } from './qualifications.dto';

/** A supporting document (certificate scan) of a qualification. */
export type QualificationDocument = QualificationDto['documents'][number];

/** PENDING, VERIFIED, REJECTED... */
export type QualificationVerification = QualificationDto['verificationStatus'];
