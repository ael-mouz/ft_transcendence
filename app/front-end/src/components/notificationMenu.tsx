import { useId } from 'react';
import Dropdown from 'react-bootstrap/Dropdown';
import { RiNotification4Fill } from 'react-icons/ri';
import { toast } from 'react-toastify';
import api from '@/lib/api';
import Notification from './Notification';
import styles from './styles/notification.module.css';
import { t } from '@/lib/text';

interface Props {
  notifications: any[];
}

export default function NotificationMenu({ notifications }: Props) {
  // The menu makes up a name of its own otherwise, and another one on the server
  const menuId = useId();
  const count = notifications.length > 0 ? notifications[notifications.length - 1].count : 0;

  // The server then tells this page that the list has changed
  const clear = async () => {
    const { ok } = await api('notifications', 'DELETE');
    if (!ok) toast.error(t('notification.clearFailed'));
  };

  return (
    <Dropdown align="end" autoClose="outside">
      <Dropdown.Toggle
        id={menuId}
        as="button"
        type="button"
        bsPrefix={`icon-button ${styles.toggle}`}
        aria-label={t('notification.count', { count })}
      >
        <RiNotification4Fill />
        {count > 0 && <span className={styles.count}>{count > 99 ? '99+' : count}</span>}
      </Dropdown.Toggle>
      <Dropdown.Menu className={styles.menu} popperConfig={{ strategy: 'fixed' }}>
        {notifications.length > 0 ? (
          <>
            <div className={styles.head}>
              <h2 className="panel-title">{t('notification.title')}</h2>
              <button type="button" className="button quiet small" onClick={clear}>
                {t('notification.clear')}
              </button>
            </div>
            {notifications.map((notification) => (
              <Notification key={notification.notification_id} notification={notification} />
            ))}
          </>
        ) : (
          <p className="empty">{t('notification.empty')}</p>
        )}
      </Dropdown.Menu>
    </Dropdown>
  );
}
