"use client";

import React, { useState, useEffect, useMemo, useSyncExternalStore } from "react";
import Link from "next/link";
import { useClient } from "@solana/react";
import { useConnectedWallet } from "@solana/kit-plugin-wallet/react";
import type { AppClient } from "@/providers/providers";
import { BattleArena } from "@/components/BattleArena";
import { PvpLobby } from "@/components/PvpLobby";
import { GauntletScreen } from "@/components/GauntletScreen";
import { StoryScreen } from "@/components/StoryScreen";
import { GuestFlow } from "@/components/guest/GuestFlow";
import { WalletConnectButton } from "@/components/WalletConnectButton";
import { DeckBuilderModal } from "@/components/DeckBuilderModal";
import { BoosterPacksModal } from "@/components/BoosterPacksModal";
import { FreePackModal } from "@/components/FreePackModal";
import { CollectionModal } from "@/components/CollectionModal";
import { TutorialModal } from "@/components/TutorialModal";
import { UsernameModal } from "@/components/UsernameModal";
import { ReferralModal } from "@/components/ReferralModal";
import { SocialLinks } from "@/components/SocialLinks";
import { SoundToggle } from "@/components/SoundToggle";
import { SettingsModal } from "@/components/SettingsModal";
import { Hub } from "@/components/home/Hub";
import { Landing } from "@/components/home/Landing";
import { pickShowcase } from "@/components/home/CardFan";
import { Settings } from "lucide-react";
import { useAuth } from "@/lib/useAuth";
import { useProfile } from "@/lib/useProfile";
import { sfx } from "@/lib/sound";
import { CARDS_DATABASE } from "@/data/cards";
import type { CardData } from "@/types/game";

export default function HomePage() {
  const client = useClient<AppClient>();
  const connectedWallet = useConnectedWallet(client);
  // The wallet plugin restores a connected wallet only on the client. Rendering wallet UI
  // before mount would not match the server HTML (hydration error), so we wait for mount.
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const walletAddress = mounted && connectedWallet ? String(connectedWallet.account.address) : null;
  const auth = useAuth(walletAddress);
  const signedIn = Boolean(walletAddress) && auth.authed;
  const profile = useProfile(walletAddress, auth.authed);
  const { collection, decks, username } = profile;

  // Cards the player has made foil (a look only).
  const foilIds = useMemo(() => new Set(collection.filter((c) => c.foil).map((c) => c.card_id)), [collection]);

  const [enteredArena, setEnteredArena] = useState(false);
  // Guest mode: no wallet. It ends by itself when the player signs in.
  const [guestPlay, setGuestPlay] = useState(false);
  const [enteredPvp, setEnteredPvp] = useState(false);
  const [enteredGauntlet, setEnteredGauntlet] = useState(false);
  const [enteredStory, setEnteredStory] = useState(false);
  const [challenge, setChallenge] = useState<string | null>(null);
  const [nameOpen, setNameOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [nameSkipped, setNameSkipped] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showDeckBuilder, setShowDeckBuilder] = useState(false);
  const [showPacksModal, setShowPacksModal] = useState(false);
  const [showFreePack, setShowFreePack] = useState(false);
  const [showInvite, setShowInvite] = useState(false);
  const [showCollection, setShowCollection] = useState(false);

  // First visit: read the challenge and invite links, show the short tutorial once (remembered in this browser).
  useEffect(() => {
    const t = setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      // Opened from a shared challenge link or blink: /?challenge=<username or wallet>
      const c = params.get("challenge");
      if (c) setChallenge(c.slice(0, 64));
      // Invite link: /?ref=<code>. Kept until the player has signed in, then sent to the server once.
      const ref = params.get("ref")?.toUpperCase();
      try {
        if (ref && /^[A-Z2-9]{8}$/.test(ref)) localStorage.setItem("solclash_ref", ref);
      } catch {
        /* storage unavailable: the invite cannot be remembered */
      }
      try {
        if (!localStorage.getItem("solclash_tutorial_seen") && !c) setShowTutorial(true);
        if (localStorage.getItem("solclash_name_skipped")) setNameSkipped(true);
      } catch {
        /* storage unavailable: skip the automatic tutorial */
      }
    }, 600);
    return () => clearTimeout(t);
  }, []);

  // A short click sound for every enabled button in the game (the sound toggle opts out).
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement | null)?.closest("button");
      if (!el || (el as HTMLButtonElement).disabled || el.closest("[data-nosound]")) return;
      sfx("click");
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  const skipName = () => {
    setNameSkipped(true);
    try {
      localStorage.setItem("solclash_name_skipped", "1");
    } catch {
      /* ignore */
    }
  };

  // First sign-in without a name: ask once (after the tutorial), unless the player chose "Later".
  const askName = signedIn && profile.loaded && username === null && !showTutorial && !nameSkipped;

  const closeTutorial = () => {
    setShowTutorial(false);
    try {
      localStorage.setItem("solclash_tutorial_seen", "1");
    } catch {
      /* ignore */
    }
  };

  const activeDeck = decks.find((d) => d.is_active) ?? decks[0];
  const activeDeckCards: CardData[] | undefined = activeDeck
    ? activeDeck.card_ids.map((id) => CARDS_DATABASE.find((c) => c.id === id)).filter((c): c is CardData => Boolean(c))
    : undefined;
  const ownedCount = new Set(collection.filter((c) => c.quantity > 0).map((c) => c.card_id)).size;
  // The fan shows the best cards of the active deck, or of the whole game while the deck is still empty.
  const showcase = pickShowcase(
    activeDeckCards && activeDeckCards.length >= 5
      ? activeDeckCards
      : CARDS_DATABASE.filter((c) => c.rarity === "LEGENDARY" || c.rarity === "EPIC"),
    5,
  );

  if ((enteredPvp || challenge) && signedIn && walletAddress) {
    return (
      <PvpLobby
        walletAddress={walletAddress}
        foilIds={foilIds}
        shareHandle={username ?? walletAddress}
        challengeName={challenge}
        onExit={() => {
          setEnteredPvp(false);
          if (challenge) {
            setChallenge(null);
            window.history.replaceState({}, "", "/");
          }
          void profile.refresh();
        }}
      />
    );
  }

  if (enteredStory && signedIn && walletAddress) {
    return (
      <StoryScreen
        walletAddress={walletAddress}
        onChanged={() => void profile.refresh()}
        onExit={() => {
          setEnteredStory(false);
          void profile.refresh();
        }}
      />
    );
  }

  if (enteredGauntlet && signedIn && walletAddress) {
    return (
      <GauntletScreen
        walletAddress={walletAddress}
        onChanged={() => void profile.refresh()}
        onExit={() => {
          setEnteredGauntlet(false);
          void profile.refresh();
        }}
      />
    );
  }

  if (guestPlay && !signedIn) {
    return (
      <GuestFlow
        walletAddress={walletAddress}
        signing={auth.signing}
        signInReady={auth.checked}
        signInError={auth.error}
        onSignIn={() => void auth.signIn()}
        onExit={() => setGuestPlay(false)}
      />
    );
  }

  if (enteredArena) {
    return (
      <BattleArena
        walletAddress={walletAddress}
        foilIds={foilIds}
        activeDeckCards={activeDeckCards}
        activeDeckName={activeDeck?.name}
        onDisconnectOrExit={() => setEnteredArena(false)}
      />
    );
  }

  return (
    <div className="min-h-dvh w-full bg-[#05050d] text-zinc-100 flex flex-col relative overflow-x-hidden">
      {/* Backdrop: violet and cyan glow plus three faint lanes */}
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -top-48 -left-24 w-[46rem] h-[46rem] bg-amber-600/20 rounded-full blur-3xl" />
        <div className="absolute top-1/3 -right-48 w-[40rem] h-[40rem] bg-orange-500/10 rounded-full blur-3xl" />
        <div className="absolute inset-0 hidden md:grid grid-cols-3 max-w-6xl mx-auto px-5 opacity-60">
          {[0, 1, 2].map((i) => (
            <div key={i} className={`border-white/[0.05] ${i < 2 ? "border-r" : ""}`} />
          ))}
        </div>
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(5,5,13,0.75))]" />
      </div>

      <nav className="relative z-20 max-w-6xl w-full mx-auto px-3 sm:px-5 py-4 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5" aria-label="SolClash home">
          <span className="font-black text-lg max-[360px]:text-base tracking-[0.18em] max-[360px]:tracking-[0.06em] bg-gradient-to-r from-white via-amber-100 to-amber-300 bg-clip-text text-transparent">
            SOLCLASH
          </span>
          <span className="max-[430px]:hidden text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-400/10 text-cyan-200 border border-cyan-300/25">
            Devnet
          </span>
        </Link>
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* On a phone the social links live in the footer, so the wallet button keeps its room. */}
          <span className="hidden sm:contents">
            <SocialLinks />
          </span>
          <span data-nosound>
            <SoundToggle />
          </span>
          <button
            onClick={() => setSettingsOpen(true)}
            aria-label="Settings"
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 hover:text-white transition cursor-pointer focus-visible:outline-2 focus-visible:outline-cyan-300"
          >
            <Settings className="w-4 h-4" />
          </button>
          <WalletConnectButton />
        </div>
      </nav>

      <main className="relative z-10 max-w-6xl w-full mx-auto px-5 pt-4 pb-14 flex-1">
        {signedIn ? (
          <Hub
            username={username}
            shards={profile.shards}
            freePacks={profile.freePacks}
            overlordPacks={profile.overlordPacks}
            decks={decks}
            activeDeckName={activeDeck?.name}
            showcase={showcase}
            ownedCount={ownedCount}
            syncing={profile.loading}
            onRanked={() => setEnteredPvp(true)}
            onGauntlet={() => setEnteredGauntlet(true)}
            onStory={() => setEnteredStory(true)}
            onPractice={() => setEnteredArena(true)}
            onTutorial={() => setShowTutorial(true)}
            onEditName={() => setNameOpen(true)}
            onDecks={() => setShowDeckBuilder(true)}
            onPacks={() => setShowPacksModal(true)}
            onFreePacks={() => setShowFreePack(true)}
            onCollection={() => setShowCollection(true)}
            onInvite={() => setShowInvite(true)}
            onProfileChanged={() => void profile.refresh()}
          />
        ) : (
          <Landing
            signedInWallet={walletAddress}
            signingIn={auth.signing}
            signInReady={auth.checked}
            signInError={auth.error}
            challenge={challenge}
            onPlayGuest={() => setGuestPlay(true)}
            onSignIn={() => void auth.signIn()}
            onTutorial={() => setShowTutorial(true)}
          />
        )}
      </main>

      <footer className="relative z-10 max-w-6xl w-full mx-auto px-5 py-5 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between text-xs text-zinc-500 gap-2">
        <span>© 2026 SolClash · Devnet beta</span>
        <nav className="flex items-center gap-4" aria-label="Legal">
          <Link href="/terms" className="hover:text-zinc-300 underline-offset-4 hover:underline">Terms</Link>
          <Link href="/privacy" className="hover:text-zinc-300 underline-offset-4 hover:underline">Privacy</Link>
          <Link href="/lore" className="hover:text-zinc-300 underline-offset-4 hover:underline">Lore</Link>
        </nav>
        <SocialLinks />
      </footer>

      {showDeckBuilder && walletAddress && (
        <DeckBuilderModal
          wallet={walletAddress}
          decks={decks}
          collection={collection}
          onClose={() => setShowDeckBuilder(false)}
          onDecksUpdated={profile.setDecks}
        />
      )}

      {showPacksModal && (
        <BoosterPacksModal
          walletAddress={walletAddress}
          onClose={() => setShowPacksModal(false)}
          onPackOpened={(_, updatedCollection) => {
            profile.setCollection(updatedCollection);
            void profile.refresh();
          }}
        />
      )}

      {showFreePack && walletAddress && (
        <FreePackModal
          freePacks={profile.freePacks}
          overlordPacks={profile.overlordPacks}
          onClose={() => setShowFreePack(false)}
          onOpened={() => void profile.refresh()}
        />
      )}

      {showInvite && walletAddress && <ReferralModal onClose={() => setShowInvite(false)} />}

      {showCollection && walletAddress && (
        <CollectionModal
          collection={collection}
          shards={profile.shards}
          onClose={() => setShowCollection(false)}
          onChanged={() => void profile.refresh()}
        />
      )}

      {showTutorial && <TutorialModal onClose={closeTutorial} />}

      {settingsOpen && (
        <SettingsModal
          signedIn={signedIn}
          username={username}
          onClose={() => setSettingsOpen(false)}
          onEditName={() => {
            setSettingsOpen(false);
            setNameOpen(true);
          }}
        />
      )}

      {(nameOpen || askName) && (
        <UsernameModal
          current={username}
          onClose={() => setNameOpen(false)}
          onSkip={askName && !nameOpen ? skipName : undefined}
          onSaved={(name) => profile.setUsername(name)}
        />
      )}
    </div>
  );
}