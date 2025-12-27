'use client';

import { useWallet, groupAndSortWallets, WalletReadyState, type AdapterWallet, type AdapterNotDetectedWallet } from '@aptos-labs/wallet-adapter-react';
import { useState } from 'react';
import Image from 'next/image';

function isRedirectable(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = navigator.userAgent.toLowerCase();
  const isMobile = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(navigator.userAgent);
  if (!isMobile) return false;
  const inAppBrowser = 
    ua.includes('wv') || 
    ua.includes('fbav') || 
    ua.includes('fban') || 
    ua.includes('line') || 
    ua.includes('instagram') || 
    ua.includes('snapchat');
  return !inAppBrowser;
}

interface WalletSelectorProps {
  onClose?: () => void;
}

// Union type for wallets that can be either detected or not detected
type Wallet = AdapterWallet | AdapterNotDetectedWallet;

export function WalletSelector({ onClose }: WalletSelectorProps) {
  const { wallets = [], notDetectedWallets = [], connect } = useWallet();
  const [connecting, setConnecting] = useState<string | null>(null);
  const [showInstallMessage, setShowInstallMessage] = useState(false);
  const [installingWallet, setInstallingWallet] = useState<string | null>(null);

  const { availableWallets, installableWallets } =
    groupAndSortWallets([...wallets, ...notDetectedWallets]);

  const handleConnect = async (walletName: string) => {
    try {
      setConnecting(walletName);
      await connect(walletName);
      onClose?.();
    } catch (error) {
      console.error('Failed to connect wallet:', error);
    } finally {
      setConnecting(null);
    }
  };

  const handleRefresh = () => {
    window.location.reload();
  };

  const handleWalletClick = (wallet: Wallet) => {
    const isWalletReady = wallet.readyState === WalletReadyState.Installed;
    const mobileSupport = 'deeplinkProvider' in wallet && wallet.deeplinkProvider;
    const isMobile = isRedirectable();

    if (!isWalletReady) {
      if (isMobile && mobileSupport && wallet.deeplinkProvider) {
        const currentUrl = window.location.href;
        const deepLinkUrl = `${wallet.deeplinkProvider}${encodeURIComponent(currentUrl)}`;
        window.location.href = deepLinkUrl;
        return;
      }
      
      if (wallet.url) {
        setInstallingWallet(wallet.name);
        setShowInstallMessage(true);
        window.open(wallet.url, '_blank');
        return;
      }
      
      console.error('No install URL available for wallet:', wallet.name);
      alert(`Unable to install ${wallet.name}. Please visit their website to install.`);
      return;
    }

    handleConnect(wallet.name);
  };

  const renderWalletButton = (wallet: Wallet) => {
    const isWalletReady = wallet.readyState === WalletReadyState.Installed;
    const mobileSupport = 'deeplinkProvider' in wallet && wallet.deeplinkProvider;
    const isConnecting = connecting === wallet.name;

    if (!isWalletReady && isRedirectable() && !mobileSupport) {
      return null;
    }

    return (
      <button
        key={wallet.name}
        onClick={() => handleWalletClick(wallet)}
        disabled={isConnecting}
        className="flex items-center gap-3 w-full p-4 border border-white/20 rounded-lg hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors bg-white/5"
      >
        {wallet.icon && (
          <Image src={wallet.icon} alt={wallet.name} width={32} height={32} className="w-8 h-8" unoptimized />
        )}
        <div className="flex-1 text-left">
          <div className="font-medium text-white">{wallet.name}</div>
          {!isWalletReady && (
            <div className="text-sm text-gray-400">
              {mobileSupport ? 'Tap to open in wallet app' : 'Click to install'}
            </div>
          )}
        </div>
        {isConnecting && (
          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
        )}
      </button>
    );
  };

  return (
    <div className="space-y-6">
      {/* Install Message Notification */}
      {showInstallMessage && installingWallet && (
        <div className="mb-4 p-4 bg-white/5 backdrop-blur-xl border border-white/20 rounded-lg">
          <div className="flex items-start gap-3">
            <div className="flex-1">
              <h4 className="font-semibold text-white mb-1">
                Installing {installingWallet}
              </h4>
              <p className="text-sm text-gray-300 mb-3">
                After installing the wallet extension, please refresh this page to connect.
              </p>
              <button
                onClick={handleRefresh}
                className="px-4 py-2 bg-white text-black rounded-lg text-sm font-medium transition-colors hover:bg-white/90"
              >
                Refresh Page
              </button>
            </div>
            <button
              onClick={() => {
                setShowInstallMessage(false);
                setInstallingWallet(null);
              }}
              className="text-gray-400 hover:text-white text-xl leading-none"
              aria-label="Close"
            >
              ×
            </button>
          </div>
        </div>
      )}

      {availableWallets.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-gray-400 mb-2">
            Installed Wallets
          </h3>
          <div className="space-y-2">
            {availableWallets.map(renderWalletButton)}
          </div>
        </div>
      )}

      {installableWallets.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-gray-400 mb-2">
            Install Wallet
          </h3>
          <p className="text-xs text-gray-500 mb-3">
            Click a wallet to install. After installation, refresh this page to connect.
          </p>
          <div className="space-y-2">
            {installableWallets.map(renderWalletButton)}
          </div>
        </div>
      )}

      {availableWallets.length === 0 && 
       installableWallets.length === 0 && (
        <div className="text-center text-gray-400 py-8">
          No wallets available. Please install a compatible Aptos wallet.
        </div>
      )}
    </div>
  );
}

