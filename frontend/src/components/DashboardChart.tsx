import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Card, Typography } from 'antd';

const { Title } = Typography;

interface Product {
    id: number;
    name: string;
    quantity: number;
    price: number;
}

interface ChartProps {
    data: Product[];
}

const DashboardChart: React.FC<ChartProps> = ({ data }) => {
    return (
        <Card style={{ marginTop: 16 }}>
            <Title level={4}>Stock Levels</Title>
            <div style={{ width: '100%', height: 300 }}>
                <ResponsiveContainer>
                    <BarChart
                        data={data}
                        margin={{
                            top: 5,
                            right: 30,
                            left: 20,
                            bottom: 5,
                        }}
                    >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="quantity" fill="#8884d8" name="Stock Quantity" />
                    </BarChart>
                </ResponsiveContainer>
            </div>
        </Card>
    );
};

export default DashboardChart;
