import React, { useEffect, useState } from 'react';
import { Table, Button, Modal, Form, Input, Select, message, Tag } from 'antd';
import { EnvironmentOutlined, PlusOutlined, EditOutlined, EyeOutlined } from '@ant-design/icons';
import axios from 'axios';
import PageHeader from '../components/PageHeader';
import ActionToolbar from '../components/ActionToolbar';

const { Option } = Select;

interface Location {
    id: number;
    name: string;
    type: string;
    parent_id: number | null;
    is_active: boolean;
    product_count: number;
}

interface StockItem {
    product_id: number;
    product_name: string;
    sku: string;
    uom: string;
    quantity: number;
    reserved_quantity: number;
    available_quantity: number;
}

const Locations: React.FC = () => {
    const [locations, setLocations] = useState<Location[]>([]);
    const [loading, setLoading] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isStockModalOpen, setIsStockModalOpen] = useState(false);
    const [selectedLocation, setSelectedLocation] = useState<Location | null>(null);
    const [stockItems, setStockItems] = useState<StockItem[]>([]);
    const [form] = Form.useForm();

    useEffect(() => {
        fetchLocations();
    }, []);

    const fetchLocations = async () => {
        setLoading(true);
        try {
            const response = await axios.get('http://localhost:3000/api/locations');
            setLocations(response.data);
        } catch (error) {
            message.error('Failed to fetch locations');
        } finally {
            setLoading(false);
        }
    };

    const handleAdd = () => {
        form.resetFields();
        setSelectedLocation(null);
        setIsModalOpen(true);
    };

    const handleEdit = (location: Location) => {
        setSelectedLocation(location);
        form.setFieldsValue(location);
        setIsModalOpen(true);
    };

    const handleViewStock = async (location: Location) => {
        setSelectedLocation(location);
        setLoading(true);
        try {
            const response = await axios.get(`http://localhost:3000/api/locations/${location.id}/stock`);
            setStockItems(response.data);
            setIsStockModalOpen(true);
        } catch (error) {
            message.error('Failed to fetch stock');
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = async (values: any) => {
        try {
            if (selectedLocation) {
                await axios.put(`http://localhost:3000/api/locations/${selectedLocation.id}`, values);
                message.success('Location updated successfully');
            } else {
                await axios.post('http://localhost:3000/api/locations', values);
                message.success('Location created successfully');
            }
            setIsModalOpen(false);
            fetchLocations();
        } catch (error) {
            message.error('Failed to save location');
        }
    };

    const getTypeColor = (type: string) => {
        const colors: any = {
            warehouse: 'blue',
            internal: 'green',
            customer: 'orange',
            supplier: 'purple',
        };
        return colors[type] || 'default';
    };

    const columns = [
        {
            title: 'Name',
            dataIndex: 'name',
            key: 'name',
            render: (text: string, record: Location) => (
                <span style={{ fontWeight: 600 }}>{text}</span>
            ),
        },
        {
            title: 'Type',
            dataIndex: 'type',
            key: 'type',
            render: (type: string) => (
                <Tag color={getTypeColor(type)}>{type.toUpperCase()}</Tag>
            ),
        },
        {
            title: 'Products',
            dataIndex: 'product_count',
            key: 'product_count',
            render: (count: number) => (
                <span style={{ color: count > 0 ? '#28a745' : '#999' }}>
                    {count} products
                </span>
            ),
        },
        {
            title: 'Status',
            dataIndex: 'is_active',
            key: 'is_active',
            render: (active: boolean) => (
                <Tag color={active ? 'success' : 'default'}>
                    {active ? 'Active' : 'Inactive'}
                </Tag>
            ),
        },
        {
            title: 'Actions',
            key: 'actions',
            render: (_: any, record: Location) => (
                <div style={{ display: 'flex', gap: 8 }}>
                    <Button
                        type="link"
                        icon={<EyeOutlined />}
                        onClick={() => handleViewStock(record)}
                    >
                        View Stock
                    </Button>
                    <Button
                        type="link"
                        icon={<EditOutlined />}
                        onClick={() => handleEdit(record)}
                    >
                        Edit
                    </Button>
                </div>
            ),
        },
    ];

    const stockColumns = [
        {
            title: 'Product',
            dataIndex: 'product_name',
            key: 'product_name',
        },
        {
            title: 'SKU',
            dataIndex: 'sku',
            key: 'sku',
        },
        {
            title: 'Quantity',
            dataIndex: 'quantity',
            key: 'quantity',
            render: (qty: number) => <span style={{ fontWeight: 600 }}>{qty}</span>,
        },
        {
            title: 'Reserved',
            dataIndex: 'reserved_quantity',
            key: 'reserved_quantity',
            render: (qty: number) => (
                <span style={{ color: qty > 0 ? '#ffc107' : '#999' }}>{qty}</span>
            ),
        },
        {
            title: 'Available',
            dataIndex: 'available_quantity',
            key: 'available_quantity',
            render: (qty: number) => (
                <span style={{ color: '#28a745', fontWeight: 600 }}>{qty}</span>
            ),
        },
        {
            title: 'UoM',
            dataIndex: 'uom',
            key: 'uom',
        },
    ];

    return (
        <div>
            <PageHeader
                title="Locations & Warehouses"
                icon={<EnvironmentOutlined />}
                breadcrumbs={[
                    { title: 'Home', path: '/' },
                    { title: 'Configuration', path: '#' },
                    { title: 'Locations' },
                ]}
                actions={
                    <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
                        Add Location
                    </Button>
                }
            />

            <div className="page-content">
                <ActionToolbar
                    leftActions={
                        <span style={{ color: '#666', fontSize: 14 }}>
                            {locations.length} locations
                        </span>
                    }
                />

                <Table
                    columns={columns}
                    dataSource={locations}
                    rowKey="id"
                    loading={loading}
                    pagination={{
                        pageSize: 10,
                        showSizeChanger: true,
                        showTotal: (total) => `Total ${total} items`,
                    }}
                />
            </div>

            {/* Add/Edit Location Modal */}
            <Modal
                title={selectedLocation ? 'Edit Location' : 'Add Location'}
                open={isModalOpen}
                onCancel={() => setIsModalOpen(false)}
                footer={null}
                width={500}
            >
                <Form form={form} layout="vertical" onFinish={handleSubmit}>
                    <Form.Item
                        label="Name"
                        name="name"
                        rules={[{ required: true, message: 'Please enter location name' }]}
                    >
                        <Input placeholder="e.g., Warehouse A, Rack 1, Production Floor" />
                    </Form.Item>

                    <Form.Item
                        label="Type"
                        name="type"
                        rules={[{ required: true, message: 'Please select type' }]}
                    >
                        <Select placeholder="Select location type">
                            <Option value="warehouse">Warehouse</Option>
                            <Option value="internal">Internal</Option>
                            <Option value="customer">Customer</Option>
                            <Option value="supplier">Supplier</Option>
                        </Select>
                    </Form.Item>

                    <Form.Item label="Parent Location" name="parent_id">
                        <Select placeholder="Select parent (optional)" allowClear>
                            {locations.map((loc) => (
                                <Option key={loc.id} value={loc.id}>
                                    {loc.name}
                                </Option>
                            ))}
                        </Select>
                    </Form.Item>

                    <Form.Item label="Status" name="is_active" initialValue={true}>
                        <Select>
                            <Option value={true}>Active</Option>
                            <Option value={false}>Inactive</Option>
                        </Select>
                    </Form.Item>

                    <Form.Item>
                        <Button type="primary" htmlType="submit" block>
                            {selectedLocation ? 'Update' : 'Create'} Location
                        </Button>
                    </Form.Item>
                </Form>
            </Modal>

            {/* View Stock Modal */}
            <Modal
                title={`Stock in ${selectedLocation?.name}`}
                open={isStockModalOpen}
                onCancel={() => setIsStockModalOpen(false)}
                footer={null}
                width={800}
            >
                <Table
                    columns={stockColumns}
                    dataSource={stockItems}
                    rowKey="product_id"
                    pagination={false}
                    locale={{ emptyText: 'No stock in this location' }}
                />
            </Modal>
        </div>
    );
};

export default Locations;
