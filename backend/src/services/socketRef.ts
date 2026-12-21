import { Server } from 'socket.io';

let _io: Server | null = null;

export const setSocketServer = (io: Server): void => {
  _io = io;
};

export const getSocketServer = (): Server | null => _io;
