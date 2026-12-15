import type { Metadata } from 'next';
import { LegalPage } from '@/components/LegalPage';
import { CONTACT_EMAIL, OPERATOR_COUNTRY, OPERATOR_NAME, SITE_NAME } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: `What data ${SITE_NAME} collects and how it is used.`,
};

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy Policy">
      <section>
        <p>
          This policy explains what personal data {SITE_NAME} collects, why, and what choices you have. The Game is operated by{' '}
          {OPERATOR_NAME} in {OPERATOR_COUNTRY}, who is the controller of this data. We keep data collection to the minimum needed to run the
          Game. There are no advertising or tracking cookies, and we do not sell personal data.
        </p>
      </section>

      <section>
        <h2>1. What we collect</h2>
        <ul>
          <li>
            <strong>Wallet address.</strong> Your public Solana address identifies your account. We never see your private keys or seed phrase.
          </li>
          <li>
            <strong>Sign-in proof.</strong> When you sign in, your wallet signs a free message. We verify it to confirm you own the wallet. The
            signature itself is not stored.
          </li>
          <li>
            <strong>Game data.</strong> Your card collection, decks, shards, free pack progress, ranked rating, match history and results, and
            leaderboard standing. Other players can see your shortened wallet address, rating and deck name when you play or appear on the
            leaderboard.
          </li>
          <li>
            <strong>Purchase records.</strong> For booster packs we store the transaction signature, your wallet address, the pack type and the
            cards you received, so a payment can be rewarded only once.
          </li>
          <li>
            <strong>Invite data.</strong> If you use an invite link, we store who invited you, when, and a one-way hash of your network
            address (the IP address itself is not stored). We use it only to prevent abuse of invite rewards, such as one person creating
            many accounts.
          </li>
          <li>
            <strong>Technical data.</strong> Our hosting provider processes standard server logs (such as IP address, browser type and the
            requested page) to deliver the site, keep it secure and find errors.
          </li>
        </ul>
      </section>

      <section>
        <h2>2. Cookies and local storage</h2>
        <ul>
          <li>
            <strong>Session cookie (<code>sc_session</code>).</strong> A strictly necessary, httpOnly cookie that keeps you signed in after you
            verify your wallet. It lasts up to 7 days, and you can remove it by clearing your browser data.
          </li>
          <li>
            <strong>Local storage.</strong> A small flag in your browser remembers that you have seen the tutorial.
          </li>
        </ul>
        <p className="mt-2">We do not use analytics or advertising cookies at the moment. If that changes, we will update this policy.</p>
      </section>

      <section>
        <h2>3. Why we use it</h2>
        <ul>
          <li>to sign you in and run the Game, matches, rewards and leaderboard;</li>
          <li>to verify payments and prevent cheating, abuse and reward farming;</li>
          <li>to keep the service secure, fix bugs and improve game balance.</li>
        </ul>
      </section>

      <section>
        <h2>4. Who processes data for us</h2>
        <p>We use these service providers, who handle data only to provide their service:</p>
        <ul>
          <li>Vercel, for hosting the website and API;</li>
          <li>Neon, for the Postgres database that stores game data;</li>
          <li>Cloudflare, for delivering card images;</li>
          <li>a Solana RPC provider, to read transactions on the blockchain.</li>
        </ul>
        <p className="mt-2">
          These providers may process data outside your country. We do not share your data with anyone else except when the law requires it.
        </p>
      </section>

      <section>
        <h2>5. Blockchain data</h2>
        <p>
          Blockchain transactions, such as a booster pack purchase, are public and permanent. We cannot edit or delete anything recorded on a
          blockchain.
        </p>
      </section>

      <section>
        <h2>6. How long we keep data</h2>
        <p>
          We keep game data while the Game is running so your progress is saved. During the beta, data may be reset. We keep purchase records
          as long as needed to prevent duplicate rewards and meet legal duties.
        </p>
      </section>

      <section>
        <h2>7. Your rights</h2>
        <p>
          Depending on where you live, you may have the right to access, correct or delete your personal data, to object to or limit how we
          use it, and to complain to a data protection authority. To use these rights, contact us
          {CONTACT_EMAIL ? (
            <>
              {' '}
              at <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
            </>
          ) : (
            ' through the links on the home page'
          )}
          , and mention the wallet address of your account. We may need you to sign a message to prove you own it.
        </p>
      </section>

      <section>
        <h2>8. Children</h2>
        <p>The Game is for adults. It is not meant for anyone under 18, and we do not knowingly collect data from children.</p>
      </section>

      <section>
        <h2>9. Changes</h2>
        <p>We may update this policy. The date at the top shows the latest version, and important changes will be announced in the Game or on our social channels.</p>
      </section>
    </LegalPage>
  );
}
