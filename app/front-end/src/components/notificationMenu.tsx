import Dropdown from 'react-bootstrap/Dropdown';
import { RiNotification4Fill } from 'react-icons/ri';
import { toast } from 'react-toastify';
import api from '@/lib/api';
import Notification from './Notification';
import styles from './styles/notification.module.css';

interface Props {
  notifications: any[];
}

export default function NotificationMenu({ notifications }: Props) {
  const count = notifications.length > 0 ? notifications[notifications.length - 1].count : 0;

  // The server then tells this page that the list has changed
  const clear = async () => {
    const { ok } = await api('notifications', 'DELETE');
    if (!ok) toast.error('Your notifications could not be cleared. Try again.');
  };

  return (
    <Dropdown align="end" autoClose="outside">
      <Dropdown.Toggle
        as="button"
        type="button"
        bsPrefix={`icon-button ${styles.toggle}`}
        aria-label={`Notifications, ${count} new`}
      >
        <RiNotification4Fill />
        {count > 0 && <span className={styles.count}>{count > 99 ? '99+' : count}</span>}
      </Dropdown.Toggle>
      <Dropdown.Menu className={styles.menu} popperConfig={{ strategy: 'fixed' }}>
        {notifications.length > 0 ? (
          <>
            <div className={styles.head}>
              <h2 className="panel-title">Notifications</h2>
              <button type="button" className="button quiet small" onClick={clear}>
                Clear all
              </button>
            </div>
            {notifications.map((notification) => (
              <Notification key={notification.notification_id} notification={notification} />
            ))}
          </>
        ) : (
          <p className="empty">You’re all caught up.</p>
        )}
      </Dropdown.Menu>
    </Dropdown>
  );
}
