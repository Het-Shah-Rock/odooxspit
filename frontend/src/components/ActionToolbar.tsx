import React from 'react';
import { Button, Space } from 'antd';

interface ActionToolbarProps {
    leftActions?: React.ReactNode;
    rightActions?: React.ReactNode;
}

const ActionToolbar: React.FC<ActionToolbarProps> = ({ leftActions, rightActions }) => {
    return (
        <div className="action-toolbar">
            <div className="action-toolbar-left">
                {leftActions}
            </div>
            <div className="action-toolbar-right">
                {rightActions}
            </div>
        </div>
    );
};

export default ActionToolbar;
