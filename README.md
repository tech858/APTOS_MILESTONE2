# zKYC - Zero-Knowledge KYC Verification Platform

A zero-knowledge proof-based KYC verification system with blockchain integration. The platform consists of three main components:

- **[SDK](./SDK/)**: Next.js web SDK for KYC verification interface
- **[ZK SERVER](./ZK%20SERVER/)**: Express.js server for zero-knowledge proof generation
- **[DEMO PAGE](./DEMO%20PAGE/)**: Demo implementation of the SDK

## Move Smart Contract

The project includes an Aptos Move smart contract for storing KYC commitment hashes on-chain. The contract is located in [`MOVE SMARTCONTRACT/sources/ZKYCCommitment.move`](./MOVE%20SMARTCONTRACT/sources/ZKYCCommitment.move).

The smart contract provides:

- **Commitment Storage**: Stores SHA-256 hashes of verified KYC proofs
- **Validity Windows**: Each commitment includes an expiration timestamp
- **Verification Function**: On-chain verification of commitment existence and validity
- **Revocation Support**: Ability to revoke commitments when needed

The contract uses Aptos's `SmartTable` for efficient hash storage and includes event emissions for commitment publishing and revocation. The SDK interacts with this contract through the Aptos TypeScript SDK to commit verified KYC proofs to the blockchain.

## SDK Project

The SDK is a Next.js-based web application that provides the complete KYC verification interface. It handles document capture, face matching, liveness detection, and integrates with the Aptos blockchain to commit verified proofs. The SDK manages the entire user verification workflow from initial document submission through to blockchain commitment.

**How to start:**

1. Navigate to the SDK directory:
   ```bash
   cd SDK
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file in the `SDK/` directory with the environment variables (see Environment Variables section).

4. Run the development server:
   ```bash
   npm run dev
   ```

The SDK will be available at `http://localhost:3000`.

## ZK SERVER Project

The ZK SERVER is an Express.js server that handles zero-knowledge proof generation through zkPass integration. It processes KYC verification requests, generates zero-knowledge proofs that verify user attributes without exposing personal data, and manages webhook callbacks from third-party verification services.

**How to start:**

1. Navigate to the ZK SERVER directory:
   ```bash
   cd "ZK SERVER"
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file in the `ZK SERVER/` directory with the environment variables (see Environment Variables section).

4. Start the server:
   ```bash
   node src/server.js
   ```

The server will run on the port specified in your `.env` file (default: 3003).

## DEMO PAGE Project

The DEMO PAGE is a Next.js demonstration application that showcases how to integrate the zKYC SDK. It provides a simple interface for testing the KYC verification flow with a pre-configured production API key, making it easy to see the SDK in action without additional setup.

**How to start:**

1. Navigate to the DEMO PAGE directory:
   ```bash
   cd "DEMO PAGE"
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Create a `.env` file in the `DEMO PAGE/` directory with the environment variables (see Environment Variables section).

4. Run the development server:
   ```bash
   npm run dev
   ```

## Environment Variables

Environment variable configurations for all projects are documented in a separate environment variables document. Please refer to that document for the complete list of required environment variables and their values for each project.
