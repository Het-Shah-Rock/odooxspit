import React, { useState } from 'react';
import { Layout, Menu, Avatar, Dropdown, Badge, Input, message } from 'antd';
import type { MenuProps } from 'antd';
import {
    PieChartOutlined,
    AppstoreOutlined,
    SwapOutlined,
    ShopOutlined,
    BarChartOutlined,
    UserOutlined,
    BellOutlined,
    SettingOutlined,
    LogoutOutlined,
    SearchOutlined,
    MenuFoldOutlined,
    MenuUnfoldOutlined,
    EnvironmentOutlined,
} from '@ant-design/icons';
import { Outlet, useNavigate, useLocation, Link } from 'react-router-dom';
import './MainLayout.css';

const { Header, Content, Footer, Sider } = Layout;

const MainLayout: React.FC = () => {
    const [collapsed, setCollapsed] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();

    const menuItems: MenuProps['items'] = [
        {
            key: '/',
            icon: <PieChartOutlined />,
            label: <Link to="/">Dashboard</Link>,
        },
        {
            key: 'inventory',
            icon: <AppstoreOutlined />,
            label: 'Inventory',
            children: [
                {
                    key: '/products',
                    icon: <AppstoreOutlined />,
                    label: <Link to="/products">Products</Link>,
                },
                {
                    key: '/transactions',
                    icon: <SwapOutlined />,
                    label: <Link to="/transactions">Transactions</Link>,
                },
            ],
        },
        {
            key: 'warehouse',
            icon: <EnvironmentOutlined />,
            label: 'Warehouse',
            children: [
                {
                    key: '/receipts',
                    label: <Link to="/receipts">Receipts (Incoming)</Link>,
                },
                {
                    key: '/deliveries',
                    label: <Link to="/deliveries">Deliveries (Outgoing)</Link>,
                },
                {
                    key: '/transfers',
                    label: <Link to="/transfers">Internal Transfers</Link>,
                },
                {
                    key: '/stock-ledger',
                    label: <Link to="/stock-ledger">Stock Ledger</Link>,
                },
            ],
        },
        {
            key: 'configuration',
            icon: <SettingOutlined />,
            label: 'Configuration',
            children: [
                {
                    key: '/locations',
                    icon: <EnvironmentOutlined />,
                    label: <Link to="/locations">Locations</Link>,
                },
                {
                    key: '/suppliers',
                    icon: <ShopOutlined />,
                    label: <Link to="/suppliers">Suppliers</Link>,
                },
            ],
        },
        {
            key: '/reports',
            icon: <BarChartOutlined />,
            label: <Link to="/reports">Reports</Link>,
        },
    ];

    const userMenuItems: MenuProps['items'] = [
        {
            key: 'profile',
            icon: <UserOutlined />,
            label: 'Profile',
        },
        {
            key: 'settings',
            icon: <SettingOutlined />,
            label: 'Settings',
        },
        {
            type: 'divider',
        },
        {
            key: 'logout',
            icon: <LogoutOutlined />,
            label: 'Logout',
            danger: true,
        },
    ];

    const handleUserMenuClick = ({ key }: { key: string }) => {
        if (key === 'logout') {
            localStorage.removeItem('user');
            localStorage.removeItem('token');
            navigate('/login');
        } else if (key === 'profile') {
            message.info('Profile page coming soon');
        } else if (key === 'settings') {
            message.info('Settings page coming soon');
        }
    };

    return (
        <Layout style={{ minHeight: '100vh' }}>
            <Sider
                collapsible
                collapsed={collapsed}
                onCollapse={setCollapsed}
                width={240}
                theme="light"
            >
                <div className="logo-container">
                    {!collapsed ? (
                        <div className="logo-full">
                            <AppstoreOutlined style={{ fontSize: 24, color: '#714B67' }} />
                            <span className="logo-text">StockMaster</span>
                        </div>
                    ) : (
                        <AppstoreOutlined style={{ fontSize: 24, color: '#714B67' }} />
                    )}
                </div>
                <Menu
                    mode="inline"
                    selectedKeys={[location.pathname]}
                    items={menuItems}
                />
            </Sider>

            <Layout>
                <Header className="main-header">
                    <div className="header-left">
                        <div
                            className="header-trigger"
                            onClick={() => setCollapsed(!collapsed)}
                        >
                            {collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
                        </div>
                        <Input
                            className="header-search"
                            placeholder="Search..."
                            prefix={<SearchOutlined />}
                            style={{ width: 300 }}
                        />
                    </div>

                    <div className="header-right">
                        <Badge count={5} size="small">
                            <BellOutlined className="header-icon" />
                        </Badge>

                        <Dropdown
                            menu={{ items: userMenuItems, onClick: handleUserMenuClick }}
                            placement="bottomRight"
                        >
                            <div className="header-user">
                                <Avatar size="small" icon={<UserOutlined />} />
                                {!collapsed && <span className="header-username">Admin User</span>}
                            </div>
                        </Dropdown>
                    </div>
                </Header>

                <Content className="main-content">
                    <div className="content-wrapper">
                        <Outlet />
                    </div>
                </Content>

                <Footer className="main-footer">
                    StockMaster ©{new Date().getFullYear()} - Professional Inventory Management
                </Footer>
            </Layout>
        </Layout>
    );
};

export default MainLayout;
