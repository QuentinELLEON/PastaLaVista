import { DevOnly } from '../../dev/Simulators';
import { useT } from '../../state/SessionProvider';
import { Button } from '../shared/Button';
import { QrCode } from '../shared/QrCode';
import type { useKioskLogin } from './kioskHooks';

export function KioskLoginPanel({ login }: { login: ReturnType<typeof useKioskLogin> }) {
  const t = useT();
  return (
    <div className="k-login">
      {login.qrValue ? (
        <QrCode value={login.qrValue} size={130} label={t('home.alreadyCustomer')} />
      ) : null}
      <div className="k-stack" style={{ flex: 1, gap: 6 }}>
        <h2 style={{ fontSize: 'var(--text-30)', fontWeight: 800 }}>{t('home.alreadyCustomer')}</h2>
        <p style={{ fontSize: 'var(--text-22)', color: 'var(--muted)' }}>{t('home.scanHint')}</p>
        {login.status === 'creating' ? (
          <p className="k-status" role="status">
            {t('home.loginLoading')}
          </p>
        ) : null}
        {login.status === 'error' ? (
          <p className="k-status" role="alert">
            {t('home.loginError')}
          </p>
        ) : null}
        <DevOnly>
          <Button
            variant="success"
            disabled={!login.qrValue}
            onClick={() => void login.simulatePhoneScan()}
            style={{
              height: 'auto',
              minHeight: 72,
              fontSize: 'var(--text-18)',
              padding: '8px 12px',
            }}
          >
            {t('home.simulateScan')}
          </Button>
        </DevOnly>
      </div>
    </div>
  );
}
