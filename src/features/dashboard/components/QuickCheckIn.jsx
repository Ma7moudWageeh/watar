import React from 'react';
import CheckInModal from '../../../components/CheckInModal';

export const QuickCheckIn = ({ isOpen, onClose }) => {
  return <CheckInModal isOpen={isOpen} onClose={onClose} />;
};

export default QuickCheckIn;
