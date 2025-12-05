
import React from 'react';

const LoadingSpinner: React.FC = () => (
  <div className="flex flex-col items-center justify-center space-y-4">
    <div className="animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-yellow-200"></div>
    <p className="text-yellow-200 font-cinzel text-lg">Consulting the oracle...</p>
  </div>
);

export default LoadingSpinner;
