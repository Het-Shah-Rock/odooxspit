import React from 'react';
import { Card, Col, Row, Statistic } from 'antd';
import { ShoppingOutlined, DollarOutlined, WarningOutlined } from '@ant-design/icons';

interface StatsProps {
    totalValue: number;
    totalProducts: number;
    lowStock: number;
}

const DashboardStats: React.FC<StatsProps> = ({ totalValue, totalProducts, lowStock }) => {
    return (
        <Row gutter={16}>
            <Col span={8}>
                <Card bordered={false}>
                    <Statistic
                        title="Total Inventory Value"
                        value={totalValue}
                        precision={2}
                        valueStyle={{ color: '#3f8600' }}
                        prefix={<DollarOutlined />}
                        suffix=""
                    />
                </Card>
            </Col>
            <Col span={8}>
                <Card bordered={false}>
                    <Statistic
                        title="Total Products"
                        value={totalProducts}
                        valueStyle={{ color: '#1677ff' }}
                        prefix={<ShoppingOutlined />}
                        suffix=""
                    />
                </Card>
            </Col>
            <Col span={8}>
                <Card bordered={false}>
                    <Statistic
                        title="Low Stock Items"
                        value={lowStock}
                        valueStyle={{ color: '#cf1322' }}
                        prefix={<WarningOutlined />}
                        suffix=""
                    />
                </Card>
            </Col>
        </Row>
    );
};

export default DashboardStats;
