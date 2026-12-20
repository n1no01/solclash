"use client";

import { useState } from "react";
import {
  useConnect,
  useConnectedWallet,
  useDisconnect,
  useWallets,
  useWalletStatus
} from "@solana/kit-plugin-wallet/react";
import { useClient } from "@solana/react";
import type { AppClient } from "../providers/providers";

function truncate(address: string) {
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}

/**
 * Phones have no browser extensions. The usual way in is to open the site inside the wallet app's own browser,
 * where the wallet is already available. These links open this exact page there.
 */
function MobileWalletHelp() {
  const url = encodeURIComponent(window.location.href);
  const origin = encodeURIComponent(window.location.origin);
  const apps = [
    { name: 'Phantom', href: `https://phantom.app/ul/browse/${url}?ref=${origin}` },
    { name: 'Solflare', href: `https://solflare.com/ul/v1/browse/${url}?ref=${origin}` },
  ];
  return (
    <div className="space-y-2">
      <p className="text-sm text-zinc-300">No wallet found in this browser.</p>
      <p className="text-xs text-zinc-400 leading-snug">
        On a phone, open SolClash inside your wallet app. Tap one below, then connect there.
      </p>
      {apps.map((a) => (
        <a
          key={a.name}
          href={a.href}
          className="flex w-full items-center justify-between rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-zinc-200 hover:bg-white/10"
        >
          <span>Open in {a.name}</span>
          <span className="text-xs text-zinc-400">App</span>
        </a>
      ))}
      <p className="text-xs text-zinc-500 leading-snug">On a computer, install a wallet extension such as Phantom or Solflare and reload.</p>
    </div>
  );
}

export function WalletConnectButton() {
  const client = useClient<AppClient>();
  const status = useWalletStatus(client);
  const wallets = useWallets(client);
  const connected = useConnectedWallet(client);
  const connect = useConnect(client);
  const disconnect = useDisconnect(client);
  const [open, setOpen] = useState(false);

  const address = connected ? String(connected.account.address) : null;
  const error = connect.error ?? disconnect.error;

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center justify-between gap-1.5 sm:gap-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-3 sm:px-4 py-2.5 text-sm font-semibold text-white transition cursor-pointer whitespace-nowrap"
      >
        {address ? (
          <span className="font-mono">{truncate(address)}</span>
        ) : (
          <span>
            Connect<span className="max-[420px]:hidden"> wallet</span>
          </span>
        )}
        <span className="text-xs text-zinc-400">{open ? "▲" : "▼"}</span>
      </button>

      {open ? (
        <div className="absolute right-0 max-sm:fixed max-sm:left-3 max-sm:right-3 max-sm:top-[4.5rem] max-sm:mt-0 max-sm:w-auto z-30 mt-2 w-72 rounded-2xl border border-white/15 bg-zinc-900 p-3 shadow-2xl">
          {connected ? (
            <div className="space-y-3">
              <div className="rounded-lg border border-white/10 bg-black/40 px-3 py-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-zinc-400">
                  Connected
                </p>
                <p
                  className="font-mono text-sm text-white"
                  title={address ?? ""}
                >
                  {address ? truncate(address) : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  void disconnect.dispatch();
                  setOpen(false);
                }}
                className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-zinc-200 hover:bg-white/10 cursor-pointer"
              >
                Disconnect
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-400">
                Wallet Standard
              </p>
              <div className="space-y-1.5">
                {wallets.length === 0 ? (
                  <MobileWalletHelp />
                ) : (
                  wallets.map((wallet) => (
                    <button
                      key={wallet.name}
                      type="button"
                      disabled={connect.isRunning || status === "pending"}
                      onClick={() => {
                        void connect.dispatch(wallet);
                        setOpen(false);
                      }}
                      className="flex w-full items-center justify-between rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm font-medium text-zinc-200 hover:bg-white/10 cursor-pointer disabled:opacity-50"
                    >
                      <span>{wallet.name}</span>
                      <span className="text-xs text-zinc-400">Connect</span>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
          {error ? (
            <p className="mt-2 text-sm font-semibold text-red-400">
              {error instanceof Error ? error.message : String(error)}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}