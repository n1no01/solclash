import type { Metadata } from 'next';
import { LegalPage } from '@/components/LegalPage';
import { CONTACT_EMAIL, OPERATOR_COUNTRY, OPERATOR_NAME, SITE_NAME } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Terms of Use',
  description: `The rules for playing ${SITE_NAME}.`,
};

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Use">
      <section>
        <p>
          These terms govern your use of {SITE_NAME} (the &quot;Game&quot;), operated by {OPERATOR_NAME} from {OPERATOR_COUNTRY}.
          By connecting a wallet or playing, you agree to them. If you do not agree, please do not use the Game.
        </p>
      </section>

      <section>
        <h2>1. Public beta on devnet</h2>
        <p>
          The Game is currently a public beta running on the Solana <strong>devnet</strong> test network. Devnet SOL has no monetary value, and
          neither do cards, packs, shards, ratings or any other item in the Game. Nothing in the Game is an investment, a security, a token,
          or a promise of future tokens, airdrops, rewards or profit. Features, rules, card stats and balance can change at any time, and
          player data may be reset during the beta.
        </p>
        <p className="mt-2">
          If features involving real assets (for example on Solana mainnet) are launched later, they will come with additional terms that you
          must accept first.
        </p>
      </section>

      <section>
        <h2>2. Who can play</h2>
        <p>
          You must be at least 18 years old, or of legal age in your country, to connect a wallet and play. You are responsible for making sure
          that using the Game is legal where you live.
        </p>
      </section>

      <section>
        <h2>3. Your wallet and account</h2>
        <ul>
          <li>Your account is your Solana wallet address. You sign in by signing a free message; this never sends a transaction or moves funds.</li>
          <li>You are solely responsible for your wallet, seed phrase and private keys. We can never ask for them, and you should never share them.</li>
          <li>Buying a booster pack on devnet is a transaction you approve in your wallet. Transactions on a blockchain cannot be reversed by us.</li>
        </ul>
      </section>

      <section>
        <h2>4. Fair play</h2>
        <p>You agree not to:</p>
        <ul>
          <li>cheat, exploit bugs, or tamper with the Game, its API or other players&apos; experience;</li>
          <li>use bots, scripts or multiple wallets to farm free packs, shards, ratings or leaderboard positions;</li>
          <li>attempt to attack, overload or gain unauthorized access to the Game or its infrastructure;</li>
          <li>harass others or use the Game for anything unlawful.</li>
        </ul>
        <p className="mt-2">
          We may reset progress, remove rewards, or block wallets that break these rules. Ranked results, ratings and leaderboard positions are
          decided by our servers and are final.
        </p>
      </section>

      <section>
        <h2>5. Game items</h2>
        <p>
          Cards, packs and shards are virtual items that exist only inside the Game. You get a limited right to use them to play. They are not
          property that you can sell or transfer through the Game, and we may change, rebalance, remove or reset them, for example to fix
          balance problems or errors.
        </p>
      </section>

      <section>
        <h2>6. Our content</h2>
        <p>
          The Game, its name, logo, card art, text and code belong to {OPERATOR_NAME} or its licensors and are protected by copyright. You may
          not copy or redistribute them without permission, except for normal sharing of screenshots and videos of gameplay.
        </p>
      </section>

      <section>
        <h2>7. No warranty</h2>
        <p>
          The Game is provided &quot;as is&quot; and &quot;as available&quot;, without warranties of any kind. As a beta, it may contain bugs, be
          unavailable, or lose data. We do not guarantee uninterrupted or error-free operation, or the availability of any wallet, network or
          third-party service.
        </p>
      </section>

      <section>
        <h2>8. Limit of liability</h2>
        <p>
          To the extent permitted by law, {OPERATOR_NAME} is not liable for indirect or consequential losses, or for loss of data, items,
          devnet assets, or wallet access arising from your use of the Game. Nothing in these terms limits liability that cannot be limited by
          law.
        </p>
      </section>

      <section>
        <h2>9. Changes and ending use</h2>
        <p>
          We may update these terms, and the date at the top shows the latest version. By continuing to play after a change you accept the
          new terms. You can stop playing at any time by disconnecting your wallet. We may suspend or end the Game or your access at any time.
        </p>
      </section>

      <section>
        <h2>10. Governing law</h2>
        <p>
          These terms are governed by the laws of {OPERATOR_COUNTRY}, without affecting any mandatory consumer rights you have where you live.
          {CONTACT_EMAIL ? ` Please contact ${CONTACT_EMAIL} first so we can try to solve any problem informally.` : ''}
        </p>
      </section>
    </LegalPage>
  );
}
