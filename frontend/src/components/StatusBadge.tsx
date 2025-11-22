import React from 'react';

type StatusType = 'success' | 'warning' | 'danger' | 'info' | 'default';

interface StatusBadgeProps {
    status: StatusType;
    text: string;
    icon?: React.ReactNode;
}

const StatusBadge: React.FC<StatusBadgeProps> = ({ status, text, icon }) => {
    return (
        <span className={`status-badge status-badge-${status}`}>
            {icon && <span style={{ marginRight: 4 }}>{icon}</span>}
            {text}
        </span>
    );
};

export default StatusBadge;
