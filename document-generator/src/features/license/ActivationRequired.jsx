/**
 * After the 15-day trial an unlicensed copy may create 3 more documents in total (license.rs).
 *  - FreeDocsNotice: while some are left — a popup once per start that can be closed.
 *  - ActivationRequired: none left (or the license ended) — cannot be closed: the user signs in or
 *    enters a license. Nothing is deleted.
 */

import { useState } from 'react';
import Icon from '../../components/Icon.jsx';
import { useAppData } from '../../hooks/useAppData.jsx';
import { useToast } from '../../hooks/useUi.jsx';
import { refreshLicense } from '../../services/licenseService.js';
import { openExternal } from '../../services/systemService.js';
import { APP_CONFIG } from '../../config/appConfig.js';
import ActivationOptions from './ActivationOptions.jsx';

export default function ActivationRequired() {
  const { license, setLicense } = useAppData();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const problem = license?.licenseProblem;
  const hasLicense = !!license?.license;
  const checkAgain = async () => {
    setBusy(true);
    try {
      const s = await refreshLicense();
      await setLicense(s);
      if (s.licensed) toast.success('Thank you — your license is active again.');
      else toast.error(s.license?.status === 'expired' ? 'The license is still expired. Renew it in your account, then check again.' : 'The license is still not active. Please contact us.');
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };
  const message =
    problem === 'expired'
      ? 'Your DocGen license has expired. To continue, log in with your account or enter a valid license.'
      : problem === 'suspended' || problem === 'revoked'
        ? 'Your DocGen license is not active. To continue, log in with your account or enter a valid license.'
        : `Your ${license?.trialDays || 15}-day free trial has ended and the ${license?.freeDocsLimit || 3} free documents are used. To continue creating documents, log in with your account or enter a valid license. Your documents are kept.`;
  return (
    <div className="modal-backdrop activation-backdrop" data-testid="activation-required">
      <div className="modal activation-modal" role="alertdialog" aria-modal="true" aria-labelledby="activation-title">
        <h2 id="activation-title">Activation required</h2>
        <p className="muted">{message}</p>
        {hasLicense && (
          <div className="row gap wrap activation-renew">
            {problem === 'expired' && license.portalUrl && (
              <button className="btn btn-primary" onClick={() => openExternal(`${license.portalUrl}/account`).catch((e) => toast.error(e.message))} data-testid="renew-online">
                Renew online
              </button>
            )}
            <button className="btn" onClick={checkAgain} disabled={busy} data-testid="check-again">
              {busy ? 'Checking…' : 'I have renewed — check again'}
            </button>
          </div>
        )}
        <ActivationOptions />
        <p className="activation-note small muted">
          You can request through email or call for extending your time.
          <br />
          {APP_CONFIG.supportEmail} · {APP_CONFIG.supportPhone}
        </p>
      </div>
    </div>
  );
}

/** Once per start of the app (it shows again next time, with the documents left). */
export function FreeDocsNotice({ onClose }) {
  const { license } = useAppData();
  const left = license.freeDocsLeft;
  const limit = license.freeDocsLimit || 3;
  const close = () => onClose?.();
  return (
    <div className="modal-backdrop activation-backdrop" data-testid="free-docs-notice">
      <div className="modal activation-modal" role="dialog" aria-modal="true" aria-labelledby="free-title">
        <button className="icon-btn modal-close-corner" onClick={close} aria-label="Close" data-testid="free-docs-close">
          <Icon name="x" size={18} />
        </button>
        <h2 id="free-title">Your free trial has ended</h2>
        <p className="muted">
          You can still create{' '}
          <strong data-testid="free-docs-left">
            {left} more {left === 1 ? 'document' : 'documents'}
          </strong>{' '}
          for free ({limit} in total after the trial; deleting a document does not give it back). Activate DocGen for unlimited documents.
        </p>
        <ActivationOptions onDone={close} />
        <div className="row center">
          <button className="btn btn-ghost" onClick={close} data-testid="free-docs-continue">
            Continue with {left} free {left === 1 ? 'document' : 'documents'}
          </button>
        </div>
      </div>
    </div>
  );
}
