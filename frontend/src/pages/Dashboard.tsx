import React, { useEffect, useState } from 'react';
import { Typography, Spin, message } from 'antd';
import axios from 'axios';
import DashboardStats from '../components/DashboardStats';
import DashboardChart from '../components/DashboardChart';

const { Title } = Typography;

interface DashboardData {
    totalValue: number;
    totalProducts: number;
    lowStock: number;
    recentProducts: any[];
}

const Dashboard: React.FC = () => {
    const [data, setData] = useState<DashboardData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const response = await axios.get('http://localhost:3000/api/dashboard/stats');
                setData(response.data);
            } catch (error) {
                message.error('Failed to fetch dashboard data');
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, []);

    if (loading) {
        return <Spin size="large" style={{ display: 'block', margin: 'auto', marginTop: 50 }} />;
    }

    return (
        <div>
            <Title level={2}>Dashboard</Title>
            {data && (
                <>
                    <DashboardStats
                        totalValue={data.totalValue}
                        totalProducts={data.totalProducts}
                        lowStock={data.lowStock}
                    />
                    <DashboardChart data={data.recentProducts} />
                </>
            )}
        </div>
    );
};

export default Dashboard;
