import { pgTable, text, timestamp, uuid, pgEnum, jsonb } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { user } from "./auth";

export const kycVerificationStatus = pgEnum("kyc_verification_status", ["pending", "approved", "rejected", "expired"]);

export const userKycProofs = pgTable(
    "user_kyc_proofs",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        userId: uuid("user_id")
            .notNull()
            .unique()
            .references(() => user.id, { onDelete: "cascade" }),
        applicantId: text("applicant_id"),
        verificationStatus: kycVerificationStatus("verification_status"),
        verifiedAt: timestamp("verified_at"),
        expiresAt: timestamp("expires_at"),
        createdAt: timestamp("created_at").defaultNow().notNull(),
        updatedAt: timestamp("updated_at")
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
);

export const customerKycProofs = pgTable(
    "customer_kyc_proofs",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        userId: uuid("user_id")
            .notNull()
            .references(() => user.id, { onDelete: "cascade" }),
        applicantId: text("applicant_id"),
        documentId: text("document_id"),
        email: text("email"),
        expiresAt: timestamp("expires_at"),
        hash: text("hash"), // SHA-256 hash of the KYC proof payload
        tempHash: text("temp_hash"), // Encrypted proof stored temporarily, encrypted with token-derived key
        tokenId: uuid("token_id"), // Reference to sdk_token.id for proof retrieval
        zkData: jsonb("zk_data").$type<{
            isBigger18?: boolean; // Only set when verification is complete
            isMale?: boolean; // Only set when verification is complete
            isKycStatus: boolean;
            country: string;
            expiracyDate: string;
        }>(),
        createdAt: timestamp("created_at").defaultNow().notNull(),
        updatedAt: timestamp("updated_at")
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
);

export const userKycProofsRelations = relations(userKycProofs, ({ one }) => ({
    user: one(user, {
        fields: [userKycProofs.userId],
        references: [user.id],
    }),
}));

export const customerKycProofsRelations = relations(customerKycProofs, ({ one }) => ({
    user: one(user, {
        fields: [customerKycProofs.userId],
        references: [user.id],
    }),
}));

export const customerKycProofsAptos = pgTable(
    "customer_kyc_proofs_aptos",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        userId: uuid("user_id")
            .notNull()
            .references(() => user.id, { onDelete: "cascade" }),
        applicantId: text("applicant_id"),
        documentId: text("document_id"),
        email: text("email"),
        expiresAt: timestamp("expires_at"),
        hash: text("hash"), // SHA-256 hash of the KYC proof payload
        tempHash: text("temp_hash"), // Encrypted proof stored temporarily, encrypted with token-derived key
        tokenId: uuid("token_id"), // Reference to sdk_token.id for proof retrieval
        zkData: jsonb("zk_data").$type<{
            isBigger18?: boolean; // Only set when verification is complete
            isMale?: boolean; // Only set when verification is complete
            isKycStatus: boolean;
            country: string;
            expiracyDate: string;
        }>(),
        commitmentHash: text("commitment_hash"), // Hash committed to Aptos blockchain
        transactionHash: text("transaction_hash"), // Aptos transaction hash
        walletAddress: text("wallet_address"), // User's Aptos wallet address
        userSignature: jsonb("user_signature").$type<{
            signature: string | object;
            public_key?: string;
            signature_type?: string;
            binding_message: {
                commitment_hash: string;
                wallet_address: string;
                timestamp: number;
                nonce: string;
            };
            fullMessage?: string;
        }>(), // User's cryptographic signature proving authorization
        committedAt: timestamp("committed_at"), // When committed to chain
        createdAt: timestamp("created_at").defaultNow().notNull(),
        updatedAt: timestamp("updated_at")
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
);

export const customerKycProofsAptosRelations = relations(customerKycProofsAptos, ({ one }) => ({
    user: one(user, {
        fields: [customerKycProofsAptos.userId],
        references: [user.id],
    }),
}));

