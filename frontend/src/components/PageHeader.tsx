import React from 'react';
import { Breadcrumb } from 'antd';
import { Link } from 'react-router-dom';
import './PageHeader.css';

interface BreadcrumbItem {
    title: string;
    path?: string;
}

interface PageHeaderProps {
    title: string;
    icon?: React.ReactNode;
    breadcrumbs?: BreadcrumbItem[];
    actions?: React.ReactNode;
    extra?: React.ReactNode;
}

const PageHeader: React.FC<PageHeaderProps> = ({
    title,
    icon,
    breadcrumbs,
    actions,
    extra
}) => {
    return (
        <div className="page-header">
            {breadcrumbs && breadcrumbs.length > 0 && (
                <div className="page-header-breadcrumb">
                    <Breadcrumb>
                        {breadcrumbs.map((item, index) => (
                            <Breadcrumb.Item key={index}>
                                {item.path ? (
                                    <Link to={item.path}>{item.title}</Link>
                                ) : (
                                    item.title
                                )}
                            </Breadcrumb.Item>
                        ))}
                    </Breadcrumb>
                </div>
            )}

            <div className="page-header-title">
                <h1>
                    {icon && <span className="page-header-icon">{icon}</span>}
                    {title}
                </h1>
                {actions && (
                    <div className="page-header-actions">
                        {actions}
                    </div>
                )}
            </div>

            {extra && (
                <div className="page-header-extra">
                    {extra}
                </div>
            )}
        </div>
    );
};

export default PageHeader;
