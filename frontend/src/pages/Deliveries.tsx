import React, { useEffect, useState } from 'react';
import { Table, Button, Modal, Form, Input, Select, message, Tag, DatePicker, InputNumber } from 'antd';
import { SendOutlined, PlusOutlined, CheckOutlined } from '@ant-design/icons';
import axios from 'axios';
import PageHeader from '../components/PageHeader';
import ActionToolbar from '../components/ActionToolbar';

const { Option } = Select;
const { TextArea } = Input;

interface Delivery {
    id: number;
    delivery_number: string;
    customer_name: string;
    source_location_name: string;
    dest_location_name: string;
    state: string;
    scheduled_date: string;
    effective_date: string | null;
    line_count: number;
}

interface Product {
    id: number;
    name: string;
    sku: string;
    uom: string;
}

const Deliveries: React.FC = () => {
    const [deliveries, setDeliveries] = useState<Delivery[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
    const [selectedDelivery, setSelectedDelivery] = useState<any>(null);
    const [deliveryLines, setDeliveryLines] = useState<any[]>([]);
    const [form] = Form.useForm();
    const [lineForm] = Form.useForm();

    useEffect(() => {
        fetchDeliveries();
        fetchProducts();
    }, []);

    const fetchDeliveries = async () => {
        setLoading(true);
        try {
            const response = await axios.get('http://localhost:3000/api/deliveries');
            setDeliveries(response.data);
        } catch (error) {
            message.error('Failed to fetch deliveries');
        } finally {
            setLoading(false);
        }
    };

    const fetchProducts = async () => {
        try {
            const response = await axios.get('http://localhost:3000/api/products');
            setProducts(response.data);
        } catch (error) {
            console.error('Failed to fetch products');
        }
    };

    const handleAdd = () => {
        form.resetFields();
        setDeliveryLines([]);
        setIsModalOpen(true);
    };

    const handleAddLine = () => {
        lineForm.validateFields().then((values) => {
            const product = products.find(p => p.id === values.product_id);
            setDeliveryLines([...deliveryLines, {
                ...values,
                id: Date.now(),
                product_name: product?.name || '',
                sku: product?.sku || '',
                uom: product?.uom || 'Units',
                quantity_done: 0,
            }]);
            lineForm.resetFields();
        });
    };

    const handleRemoveLine = (id: number) => {
        setDeliveryLines(deliveryLines.filter(line => line.id !== id));
    };

    const handleSubmit = async (values: any) => {
        try {
            const payload = {
                ...values,
                lines: deliveryLines.map(line => ({
                    product_id: line.product_id,
                    quantity_ordered: line.quantity_ordered,
                    uom: line.uom,
                })),
            };
            await axios.post('http://localhost:3000/api/deliveries', payload);
            message.success('Delivery created successfully');
            setIsModalOpen(false);
            fetchDeliveries();
        } catch (error) {
            message.error('Failed to create delivery');
        }
    };

    const handleViewDetails = async (delivery: Delivery) => {
        try {
            const response = await axios.get(`http://localhost:3000/api/deliveries/${delivery.id}`);
            setSelectedDelivery(response.data);
            setIsDetailModalOpen(true);
        } catch (error) {
            message.error('Failed to fetch delivery details');
        }
    };

    const handleConfirm = async (id: number) => {
        try {
            await axios.post(`http://localhost:3000/api/deliveries/${id}/confirm`);
            message.success('Delivery confirmed and stock reserved');
            fetchDeliveries();
            setIsDetailModalOpen(false);
        } catch (error: any) {
            message.error(error.response?.data?.message || 'Failed to confirm delivery');
        }
    };

    const handleValidate = async (id: number) => {
        try {
            await axios.post(`http://localhost:3000/api/deliveries/${id}/validate`, {});
            message.success('Delivery validated and shipped');
            fetchDeliveries();
            setIsDetailModalOpen(false);
        } catch (error: any) {
            message.error(error.response?.data?.message || 'Failed to validate delivery');
        }
    };

    const getStateColor = (state: string) => {
        const colors: any = {
            draft: 'default',
            ready: 'processing',
            done: 'success',
            cancelled: 'error',
        };
        return colors[state] || 'default';
    };

    const columns = [
        {
            title: 'Delivery #',
            dataIndex: 'delivery_number',
            key: 'delivery_number',
            render: (text: string) => <span style={{ fontWeight: 600 }}>{text}</span>,
        },
        {
            title: 'Customer',
            dataIndex: 'customer_name',
            key: 'customer_name',
        },
        {
            title: 'State',
            dataIndex: 'state',
            key: 'state',
            render: (state: string) => (
                <Tag color={getStateColor(state)}>{state.toUpperCase()}</Tag>
            ),
        },
        {
            title: 'Lines',
            dataIndex: 'line_count',
            key: 'line_count',
            render: (count: number) => `${count} products`,
        },
        {
            title: 'Scheduled Date',
            dataIndex: 'scheduled_date',
            key: 'scheduled_date',
            render: (date: string) => new Date(date).toLocaleDateString(),
        },
        {
            title: 'Actions',
            key: 'actions',
            render: (_: any, record: Delivery) => (
                <Button type="link" onClick={() => handleViewDetails(record)}>
                    View Details
                </Button>
            ),
        },
    ];

    const lineColumns = [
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
            dataIndex: 'quantity_ordered',
            key: 'quantity_ordered',
        },
        {
            title: 'UoM',
            dataIndex: 'uom',
            key: 'uom',
        },
        {
            title: 'Action',
            key: 'action',
            render: (_: any, record: any) => (
                <Button size="small" danger onClick={() => handleRemoveLine(record.id)}>
                    Remove
                </Button>
            ),
        },
    ];

    return (
        <div>
            <PageHeader
                title="Deliveries (Outgoing Goods)"
                icon={<SendOutlined />}
                breadcrumbs={[
                    { title: 'Home', path: '/' },
                    { title: 'Warehouse', path: '#' },
                    { title: 'Deliveries' },
                ]}
                actions={
                    <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
                        Create Delivery
                    </Button>
                }
            />

            <div className="page-content">
                <ActionToolbar
                    leftActions={
                        <span style={{ color: '#666', fontSize: 14 }}>
                            {deliveries.length} deliveries
                        </span>
                    }
                />

                <Table
                    columns={columns}
                    dataSource={deliveries}
                    rowKey="id"
                    loading={loading}
                    pagination={{
                        pageSize: 10,
                        showSizeChanger: true,
                        showTotal: (total) => `Total ${total} items`,
                    }}
                />
            </div>

            {/* Create Delivery Modal */}
            <Modal
                title="Create Delivery Order"
                open={isModalOpen}
                onCancel={() => setIsModalOpen(false)}
                footer={null}
                width={800}
            >
                <Form form={form} layout="vertical" onFinish={handleSubmit}>
                    <Form.Item
                        label="Customer Name"
                        name="customer_name"
                        rules={[{ required: true, message: 'Please enter customer name' }]}
                    >
                        <Input placeholder="Customer name" />
                    </Form.Item>

                    <Form.Item label="Customer Address" name="customer_address">
                        <TextArea rows={2} placeholder="Delivery address" />
                    </Form.Item>

                    <Form.Item label="Scheduled Date" name="scheduled_date">
                        <DatePicker style={{ width: '100%' }} />
                    </Form.Item>

                    <Form.Item label="Notes" name="notes">
                        <TextArea rows={2} placeholder="Optional notes" />
                    </Form.Item>

                    <div style={{ marginBottom: 16 }}>
                        <h4>Products to Deliver</h4>
                        <Form form={lineForm} layout="inline">
                            <Form.Item name="product_id" style={{ width: 300 }}>
                                <Select placeholder="Select product">
                                    {products.map((product) => (
                                        <Option key={product.id} value={product.id}>
                                            {product.name} ({product.sku})
                                        </Option>
                                    ))}
                                </Select>
                            </Form.Item>
                            <Form.Item name="quantity_ordered">
                                <InputNumber placeholder="Quantity" min={1} />
                            </Form.Item>
                            <Button type="dashed" onClick={handleAddLine}>
                                Add Product
                            </Button>
                        </Form>

                        <Table
                            columns={lineColumns}
                            dataSource={deliveryLines}
                            rowKey="id"
                            pagination={false}
                            size="small"
                            style={{ marginTop: 16 }}
                        />
                    </div>

                    <Form.Item>
                        <Button type="primary" htmlType="submit" block disabled={deliveryLines.length === 0}>
                            Create Delivery Order
                        </Button>
                    </Form.Item>
                </Form>
            </Modal>

            {/* Delivery Details Modal */}
            <Modal
                title={`Delivery ${selectedDelivery?.delivery_number}`}
                open={isDetailModalOpen}
                onCancel={() => setIsDetailModalOpen(false)}
                footer={null}
                width={800}
            >
                {selectedDelivery && (
                    <div>
                        <div style={{ marginBottom: 16 }}>
                            <p><strong>Customer:</strong> {selectedDelivery.customer_name}</p>
                            <p><strong>State:</strong> <Tag color={getStateColor(selectedDelivery.state)}>{selectedDelivery.state.toUpperCase()}</Tag></p>
                            <p><strong>Scheduled:</strong> {new Date(selectedDelivery.scheduled_date).toLocaleString()}</p>
                        </div>

                        <Table
                            columns={[
                                { title: 'Product', dataIndex: 'product_name', key: 'product_name' },
                                { title: 'SKU', dataIndex: 'sku', key: 'sku' },
                                { title: 'Ordered', dataIndex: 'quantity_ordered', key: 'quantity_ordered' },
                                { title: 'Done', dataIndex: 'quantity_done', key: 'quantity_done' },
                                { title: 'UoM', dataIndex: 'uom', key: 'uom' },
                            ]}
                            dataSource={selectedDelivery.lines}
                            rowKey="id"
                            pagination={false}
                        />

                        <div style={{ marginTop: 16, display: 'flex', gap: 8 }}>
                            {selectedDelivery.state === 'draft' && (
                                <Button
                                    type="primary"
                                    icon={<CheckOutlined />}
                                    onClick={() => handleConfirm(selectedDelivery.id)}
                                >
                                    Confirm & Reserve Stock
                                </Button>
                            )}
                            {selectedDelivery.state === 'ready' && (
                                <Button
                                    type="primary"
                                    icon={<CheckOutlined />}
                                    onClick={() => handleValidate(selectedDelivery.id)}
                                >
                                    Validate & Ship
                                </Button>
                            )}
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
};

export default Deliveries;
