'use client';

import styles from './styles/inviteFriend.module.css';
import React, { useEffect, useState } from 'react';
import Tab from 'react-bootstrap/Tab';
import Tabs from 'react-bootstrap/Tabs';
import Modal from 'react-bootstrap/Modal';
import Cookies from 'js-cookie';

import { toast } from 'react-toastify';
import { sessionExpired } from '@/utils/notify';
import { IoIosSearch } from 'react-icons/io';
import Avatar from '@/components/Avatar/Avatar';
import { t } from '@/lib/text';

interface Props {
  show: boolean;
  close: () => void;
}

interface User {
  id: number;
  username: string;
  image_url: string;
}

interface Friend_ {
  user: User;
  is_accepted: boolean;
  is_user_from: boolean;
  blocked: boolean;
}

export default function InviteFriend({ show, close }: Props) {
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [searchedPendingFriends, setsearchedPendingFriends] = useState<Friend_[]>([]);
  const [searchedBlockedFriends, setsearchedBlockedFriends] = useState<Friend_[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<Friend_[]>([]);
  const [searchedFriends, setsearchedFriends] = useState<Friend_[]>([]);
  const [users, setUsers] = useState<Friend_[]>([]);
  const [selectedTab, setSelectedTab] = useState<string | undefined>('friends');

  const fetchUsersData = async () => {
    const access = Cookies.get('access');
    if (access) {
      try {
        const csrftoken = Cookies.get('csrftoken') || '';
        const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_HOST}/api/friends`, {
          headers: { Authorization: `Bearer ${access}`, 'X-CSRFToken': csrftoken },
        });

        if (!res.ok) throw new Error('Failed to fetch data');

        const data = await res.json();
        const transData = data.friends.map((friend: Friend_) => ({
          user: {
            id: friend.user.id,
            username: friend.user.username,
            image_url: friend.user.image_url,
          },
          is_accepted: friend.is_accepted,
          is_user_from: friend.is_user_from,
          blocked: friend.blocked,
        }));

        setUsers(transData);
        setsearchedFriends(transData.filter((friend: Friend_) => friend.is_accepted || friend.is_user_from));
        setsearchedPendingFriends(transData.filter((friend: Friend_) => !friend.is_accepted && !friend.is_user_from));
      } catch (error) {
        // console.error(`Error : ${error}`);
      }
    } else sessionExpired();
  };

  const fetchSearchUser = async () => {
    const access = Cookies.get('access');
    if (access) {
      try {
        const csrftoken = Cookies.get('csrftoken') || '';
        const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_HOST}/api/user-search`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${access}`,
            'X-CSRFToken': csrftoken,
          },
          body: JSON.stringify({ username_search: searchTerm }),
        });

        if (!res.ok) throw new Error('Failed to fetch data');

        const data = await res.json();
        const known = users.filter((friend) => friend.user.username.toLowerCase().includes(searchTerm.toLowerCase()));
        const strangers = data
          .filter((user: User) => !known.some((friend) => friend.user.id === user.id))
          .map((user: User) => ({
            user: {
              id: user.id,
              username: user.username,
              image_url: user.image_url,
            },
            is_accepted: false,
            is_user_from: false,
            blocked: false,
          }));
        // A request from the other player is answered in the "Requests" tab
        setsearchedFriends([...known.filter((friend) => friend.is_accepted || friend.is_user_from), ...strangers]);
      } catch (error) {
        // console.error(`Error : ${error}`);
      }
    } else sessionExpired();
  };

  const fetchUser = async (api: string, message: string, user_data: Friend_) => {
    const access = Cookies.get('access');

    if (access) {
      try {
        const csrftoken = Cookies.get('csrftoken') || '';
        const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_HOST}/api/${api}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${access}`,
            'X-CSRFToken': csrftoken,
          },
          body: JSON.stringify({ username: user_data.user.username }),
        });

        if (!res.ok) {
          if (res.status === 400) return toast.error(t('problem.notAllowed'));
          else throw new Error('Failed to fetch data');
        }

        const data = await res.json();
        if (data) {
          if (api === 'friends-unblock') {
            const unblockedUser = searchedBlockedFriends.find((user) => user.user.username === user_data.user.username);
            if (unblockedUser) {
              setsearchedFriends([...searchedFriends, unblockedUser]);
              setUsers([...users, unblockedUser]);
              setsearchedBlockedFriends(
                searchedBlockedFriends.filter((user) => user.user.username !== user_data.user.username),
              );
              setBlockedUsers(searchedBlockedFriends.filter((user) => user.user.username !== user_data.user.username));
            }
          }
          if (api === 'friends-remove' || api === 'friends-add' || api === 'friends-block') {
            if (api === 'friends-remove' || api === 'friends-block') {
              setUsers(users.filter((user) => user.user.username !== user_data.user.username));
              setsearchedFriends(searchedFriends.filter((friend) => friend.user.username !== user_data.user.username));
              setsearchedPendingFriends(
                searchedPendingFriends.filter((friend) => friend.user.username !== user_data.user.username),
              );
            } else {
              const updatedUsers = searchedFriends.map((item) => {
                if (item.user.username === user_data.user.username) return { ...item, is_user_from: true };
                return item;
              });
              setsearchedFriends(updatedUsers);
            }
          } else if (api === 'friends-accept') {
            users.filter((friend) => friend.user.username === user_data.user.username)[0].is_accepted = true;
            setsearchedPendingFriends(
              searchedPendingFriends.filter((friend) => friend.user.username !== user_data.user.username),
            );
          }
          toast.success(message);
        }
      } catch (error) {
        // console.error(`Error : ${error}`);
      }
    } else sessionExpired();
  };

  const fetchBlockedUsers = async () => {
    const access = Cookies.get('access');
    if (access) {
      try {
        const csrftoken = Cookies.get('csrftoken') || '';
        const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_HOST}/api/blocked-friends`, {
          headers: { Authorization: `Bearer ${access}`, 'X-CSRFToken': csrftoken },
        });

        if (!res.ok) {
          if (res.status === 400) return toast.error(t('problem.notAllowed'));
          else throw new Error('Failed to fetch data');
        }

        const data = await res.json();
        const transData = data.friends.map((friend: Friend_) => ({
          user: {
            id: friend.user.id,
            username: friend.user.username,
            image_url: friend.user.image_url,
          },
          is_accepted: friend.is_accepted,
          is_user_from: friend.is_user_from,
          blocked: friend.blocked,
        }));
        setsearchedBlockedFriends(transData.filter((friend: Friend_) => friend.blocked));
        setBlockedUsers(transData.filter((friend: Friend_) => friend.blocked));
      } catch (error) {
        // console.error(`Error : ${error}`);
      }
    }
  };

  const update = () => {
    fetchUsersData();
    fetchBlockedUsers();
  };

  useEffect(() => {
    if (show) update();
  }, [show, selectedTab]);

  const handle_search = () => {
    if (users) {
      if (searchTerm === '') setsearchedFriends(users.filter((friend) => friend.is_accepted || friend.is_user_from));
      else fetchSearchUser();
    }
  };

  const handle_pending_search = () => {
    if (users) {
      const foundPendingFriends = users.filter((friend) => !friend.is_accepted && !friend.is_user_from);
      if (searchTerm === '') setsearchedPendingFriends(foundPendingFriends);
      else {
        const foundFriends = foundPendingFriends.filter((friend) =>
          friend.user.username.toLowerCase().includes(searchTerm.toLowerCase()),
        );
        setsearchedPendingFriends(foundFriends);
      }
    }
  };

  const handle_blocked_search = () => {
    if (users) {
      const foundBlockedFriends = searchedBlockedFriends.filter((friend) => friend.blocked);
      if (searchTerm === '') setBlockedUsers(foundBlockedFriends);
      else {
        const foundFriends = foundBlockedFriends.filter((friend) =>
          friend.user.username.toLowerCase().includes(searchTerm.toLowerCase()),
        );
        setBlockedUsers(foundFriends);
      }
    }
  };

  const action = (label: string, onClick: () => void, quiet = true) => (
    <button key={label} type="button" className={`button small ${quiet ? 'quiet' : ''}`} onClick={onClick}>
      {label}
    </button>
  );

  const friendActions = (friend: Friend_) => {
    if (friend.is_accepted)
      return [
        action(t('friends.remove'), () => fetchUser('friends-remove', t('friends.done.removed'), friend)),
        action(t('friends.block'), () => fetchUser('friends-block', t('friends.done.blocked'), friend)),
      ];
    if (friend.is_user_from) return <span className={styles.waiting}>{t('friends.requestSent')}</span>;
    return action(t('friends.add'), () => fetchUser('friends-add', t('friends.done.sent'), friend), false);
  };

  const pendingActions = (friend: Friend_) => [
    !friend.is_user_from &&
      action(t('friends.accept'), () => fetchUser('friends-accept', t('friends.done.added'), friend), false),
    action(friend.is_user_from ? t('friends.cancel') : t('friends.decline'), () =>
      fetchUser('friends-remove', t('friends.done.declined'), friend),
    ),
  ];

  const blockedActions = (friend: Friend_) =>
    action(t('friends.unblock'), () => fetchUser('friends-unblock', t('friends.done.unblocked'), friend));

  const pane = (
    list: Friend_[],
    onSearch: () => void,
    actions: (friend: Friend_) => React.ReactNode,
    placeholder: string,
    empty: string,
  ) => (
    <>
      <form
        className={styles.search}
        onSubmit={(e) => {
          e.preventDefault();
          onSearch();
        }}
      >
        <input
          className="text-input"
          type="search"
          placeholder={placeholder}
          aria-label={placeholder}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <button type="submit" className="button" aria-label={t('common.search')}>
          <IoIosSearch size="1.3em" />
        </button>
      </form>
      <div className={styles.list}>
        {list?.map((friend, index) => (
          <div key={index} className={styles.row}>
            <Avatar src={friend.user.image_url} width={40} height={40} alt="" />
            <span className={`truncate ${styles.name}`} title={friend.user.username}>
              {friend.user.username}
            </span>
            {actions(friend)}
          </div>
        ))}
        {!list?.length && <p className="empty">{empty}</p>}
      </div>
    </>
  );

  return (
    <Modal show={show} onHide={close} centered aria-labelledby="friends-title">
      <Modal.Header closeButton closeVariant="white">
        <Modal.Title id="friends-title" as="h2" className="panel-title">
          {t('friends.title')}
        </Modal.Title>
      </Modal.Header>
      <Modal.Body className={styles.body}>
        <Tabs activeKey={selectedTab} className={styles.tabs} onSelect={(key) => setSelectedTab(key || undefined)}>
          <Tab eventKey="friends" title={t('friends.find')}>
            {pane(searchedFriends, handle_search, friendActions, t('friends.searchPlayers'), t('friends.searchHint'))}
          </Tab>
          <Tab eventKey="pending" title={t('friends.requests')}>
            {pane(
              searchedPendingFriends,
              handle_pending_search,
              pendingActions,
              t('friends.searchRequests'),
              t('friends.noRequests'),
            )}
          </Tab>
          <Tab eventKey="blocked" title={t('friends.blocked')}>
            {pane(
              blockedUsers,
              handle_blocked_search,
              blockedActions,
              t('friends.searchBlocked'),
              t('friends.noneBlocked'),
            )}
          </Tab>
        </Tabs>
      </Modal.Body>
    </Modal>
  );
}
