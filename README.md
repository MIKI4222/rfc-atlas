# RFC Atlas

RFC Atlas helps maintainers review dependencies on IETF standards. The app traces finalized RFC replacement graphs, shows amendments separately, and highlights evidence gaps. A team can keep a watchlist and export the current migration status for all its RFC dependencies under a shared freshness threshold.

## Use the app

1. Open **Explorer** and enter an RFC number. RFC 7230 demonstrates a split into RFCs 9110 and 9112, with RFC 8615 listed separately as an amendment.
2. Set **Max age in days** to apply a freshness threshold. The value `0` includes observations of any age. Save RFCs to **Watchlist** to run the same threshold across them and export JSON.
3. When a checkpoint is missing or stale, select **Verify checkpoint**. Connect an EIP-1193 wallet with Studio Dev test GEN, prepare the observation, review the fee estimate, and sign in the wallet. You can follow the hash in **Activity** while consensus runs and after finalization.

The watchlist and this browser's transaction history use local storage. Exported reports include the queried contract, network, and evidence threshold. A terminal is a document with no recorded replacement in its accepted metadata. Check its applicability, amendment scope, and implementation requirements before migrating.

## GenLayer integration

The app uses the `studioDevnet` chain definition from `genlayer-js` and the [deployed RFC Lineage Ledger](https://explorer-studio-next.genlayer.com/address/0x48723946846bbBbD06Cd0d174BdcC4ea2f4c70F4), chain ID `61997`. Anyone can read `get_rfc` and `migration_plan` at `LATEST_FINAL` without connecting a wallet. Writes call `observe(number, expected_revision)` in full consensus. The contract's validators independently fetch the RFC Editor and IETF Datatracker and compare normalized replacement and amendment sets. `contracts/rfc_lineage_ledger.py` is the same source as the deployed contract.

Before a write, the app fetches the current finalized revision and obtains a fee estimate. It rechecks the revision before sending and verifies the active wallet account and chain before requesting a signature. It saves the hash as soon as the wallet returns it and polls receipts across page visits. Revision conflicts can still occur while a signature is pending. Check the finalized receipt before retrying. The SDK and wallet handle the amount and network transaction format. See the [GenLayerJS docs](https://docs.genlayer.com/api-references/genlayer-js) and [contract and validator tests](https://github.com/MIKI4222/rfc-lineage-ledger).

Studio Dev contains verified test data for RFC 7230, RFC 9110 and RFC 9112. The [RFC 9112 observation receipt](https://explorer-studio-next.genlayer.com/tx/0xba3f5994457eba1ca98dc8e47eefa702be0db0ea49f750300a4f0e04a2825f3a) belongs to the deployer's wallet and reached `FINALIZED / SUCCESS`.

## Develop and deploy

Use Node.js 22.12 or later.

```sh
npm ci
npm test
npm run smoke
npm run dev
npm run build
```

`npm run smoke` reads Studio Dev and checks the existing finalized RFC 7230 split, age filter and receipt. It sends zero transactions. Import this repository into Vercel using the Vite preset. The build output is `dist`. The included Vercel rewrites serve the app on direct visits to each page. No environment variables are needed.
