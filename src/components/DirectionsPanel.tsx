import React from 'react';
import { ChevronRight } from 'lucide-react';
import { motion } from 'framer-motion';

interface DirectionsPanelProps {
  directions: google.maps.DirectionsResult | null;
}

export const DirectionsPanel: React.FC<DirectionsPanelProps> = ({ directions }) => {
  if (!directions) return null;

  const route = directions.routes[0];
  const legs = route.legs;

  return (
    <div className="bg-white rounded-lg shadow-lg p-4 max-h-[600px] overflow-y-auto">
      <h3 className="text-lg font-semibold mb-4">Turn-by-Turn Directions</h3>
      <div className="space-y-4">
        {legs.map((leg, legIndex) => (
          <div key={legIndex}>
            {legIndex > 0 && (
              <div className="border-t border-gray-200 my-4"></div>
            )}
            <div className="text-sm text-gray-600 mb-2">
              <span className="font-medium">
                {leg.start_address.split(',')[0]} → {leg.end_address.split(',')[0]}
              </span>
              <div className="text-xs text-gray-500">
                {leg.distance?.text} · {leg.duration?.text}
              </div>
            </div>
            <div className="space-y-2">
              {leg.steps.map((step, stepIndex) => (
                <motion.div
                  key={stepIndex}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: stepIndex * 0.05 }}
                  className="flex items-start space-x-2 text-sm"
                >
                  <ChevronRight className="h-4 w-4 text-gray-400 mt-1 flex-shrink-0" />
                  <div
                    dangerouslySetInnerHTML={{ __html: step.instructions }}
                    className="flex-1"
                  />
                  <span className="text-xs text-gray-500 whitespace-nowrap">
                    {step.distance?.text}
                  </span>
                </motion.div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};