/**
 * Shared Socket.IO client singleton.
 * The NotificationListener owns the connection lifecycle.
 * Other components call getSocket() to subscribe to events.
 */
import { Socket } from 'socket.io-client';

let _socket: Socket | null = null;

export const setSocket = (s: Socket | null): void => { _socket = s; };
export const getSocket = (): Socket | null => _socket;
