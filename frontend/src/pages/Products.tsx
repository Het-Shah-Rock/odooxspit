import React, { useEffect, useState } from 'react';
import { Table, Button, Modal, Form, Input, InputNumber, Space, Popconfirm, message, Select, Tag } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, ShoppingOutlined, FilterOutlined, ExportOutlined } from '@ant-design/icons';
import { useSelector, useDispatch } from 'react-redux';
import { getProducts, createProduct, updateProduct, deleteProduct, reset } from '../features/products/productSlice';
import { getSuppliers } from '../features/suppliers/supplierSlice';
import type { RootState, AppDispatch } from '../app/store';
import PageHeader from '../components/PageHeader';
import ActionToolbar from '../components/ActionToolbar';
import StatusBadge from '../components/StatusBadge';

const { Option } = Select;

const Products: React.FC = () => {
    const dispatch = useDispatch<AppDispatch>();
    const { products, isLoading, isError, message: errorMsg } = useSelector((state: RootState) => state.products);
    const { suppliers } = useSelector((state: RootState) => state.suppliers);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingProduct, setEditingProduct] = useState<any>(null);
    const [form] = Form.useForm();
    const [searchText, setSearchText] = useState('');
    const [categoryFilter, setCategoryFilter] = useState<string>('all');

    useEffect(() => {
        if (isError) {
            message.error(errorMsg);
        }
        dispatch(getProducts());
        dispatch(getSuppliers());
        return () => {
            dispatch(reset());
        };
    }, [isError, errorMsg, dispatch]);

    const handleAdd = () => {
        setEditingProduct(null);
        form.resetFields();
        setIsModalOpen(true);
    };

    const handleEdit = (record: any) => {
        setEditingProduct(record);
        form.setFieldsValue(record);
        setIsModalOpen(true);
    };

    const handleDelete = (id: number) => {
        dispatch(deleteProduct(id));
    };

    const handleOk = () => {
        form
            .validateFields()
            .then((values) => {
                if (editingProduct) {
                    dispatch(updateProduct({ id: editingProduct.id, productData: values }));
                } else {
                    dispatch(createProduct(values));
                }
                setIsModalOpen(false);
                form.resetFields();
            })
            .catch((info) => {
                console.log('Validate Failed:', info);
            });
    };

    const handleCancel = () => {
        setIsModalOpen(false);
    };

    // Get unique categories
    const categories = Array.from(new Set(products.map(p => p.category)));

    // Filter products
    const filteredProducts = products.filter(product => {
        const matchesSearch = product.name.toLowerCase().includes(searchText.toLowerCase());
        const matchesCategory = categoryFilter === 'all' || product.category === categoryFilter;
        return matchesSearch && matchesCategory;
    });

    const getStockStatus = (quantity: number) => {
        if (quantity === 0) return { status: 'danger' as const, text: 'Out of Stock' };
        if (quantity < 20) return { status: 'warning' as const, text: 'Low Stock' };
        return { status: 'success' as const, text: 'In Stock' };
    };

    const columns = [
        {
            title: 'Name',
            dataIndex: 'name',
            key: 'name',
            sorter: (a: any, b: any) => a.name.localeCompare(b.name),
            render: (text: string, record: any) => (
                <div>
                    <div style={{ fontWeight: 600 }}>{text}</div>
                    {record.sku && <div style={{ fontSize: 12, color: '#999' }}>SKU: {record.sku}</div>}
                </div>
            ),
        },
        {
            title: 'Category',
            dataIndex: 'category',
            key: 'category',
            render: (category: string) => <Tag color="blue">{category}</Tag>,
        },
        {
            title: 'Supplier',
            dataIndex: 'supplier_name',
            key: 'supplier_name',
            render: (name: string) => name || <span style={{ color: '#999' }}>No Supplier</span>,
        },
        {
            title: 'Price',
            dataIndex: 'price',
            key: 'price',
            render: (text: number) => `$${parseFloat(text.toString()).toFixed(2)}`,
            sorter: (a: any, b: any) => a.price - b.price,
        },
        {
            title: 'Quantity',
            dataIndex: 'quantity',
            key: 'quantity',
            render: (qty: number, record: any) => (
                <span style={{ fontWeight: 600 }}>
                    {qty} {record.uom || 'Units'}
                </span>
            ),
            sorter: (a: any, b: any) => a.quantity - b.quantity,
        },
        {
            title: 'Status',
            key: 'status',
            render: (_: any, record: any) => {
                const { status, text } = getStockStatus(record.quantity);
                return <StatusBadge status={status} text={text} />;
            },
        },
        {
            title: 'Actions',
            key: 'action',
            render: (_: any, record: any) => (
                <Space size="small">
                    <Button
                        type="link"
                        icon={<EditOutlined />}
                        onClick={() => handleEdit(record)}
                    >
                        Edit
                    </Button>
                    <Popconfirm
                        title="Delete the product"
                        description="Are you sure to delete this product?"
                        onConfirm={() => handleDelete(record.id)}
                        okText="Yes"
                        cancelText="No"
                    >
                        <Button type="link" danger icon={<DeleteOutlined />}>
                            Delete
                        </Button>
                    </Popconfirm>
                </Space>
            ),
        },
    ];

    return (
        <div>
            <PageHeader
                title="Products"
                icon={<ShoppingOutlined />}
                breadcrumbs={[
                    { title: 'Home', path: '/' },
                    { title: 'Products' },
                ]}
                actions={
                    <>
                        <Button icon={<ExportOutlined />}>Export</Button>
                        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
                            Create Product
                        </Button>
                    </>
                }
            />

            <div className="page-content">
                <ActionToolbar
                    leftActions={
                        <>
                            <Input.Search
                                placeholder="Search products..."
                                style={{ width: 250 }}
                                onChange={(e) => setSearchText(e.target.value)}
                                allowClear
                            />
                            <Select
                                value={categoryFilter}
                                onChange={setCategoryFilter}
                                style={{ width: 150 }}
                                suffixIcon={<FilterOutlined />}
                            >
                                <Option value="all">All Categories</Option>
                                {categories.map(cat => (
                                    <Option key={cat} value={cat}>{cat}</Option>
                                ))}
                            </Select>
                        </>
                    }
                    rightActions={
                        <span style={{ color: '#666', fontSize: 14 }}>
                            {filteredProducts.length} products
                        </span>
                    }
                />

                <Table
                    columns={columns}
                    dataSource={filteredProducts}
                    rowKey="id"
                    loading={isLoading}
                    pagination={{
                        pageSize: 10,
                        showSizeChanger: true,
                        showTotal: (total) => `Total ${total} items`
                    }}
                />
            </div>

            <Modal
                title={editingProduct ? 'Edit Product' : 'Create New Product'}
                open={isModalOpen}
                onOk={handleOk}
                onCancel={handleCancel}
                width={600}
            >
                <Form form={form} layout="vertical" name="productForm">
                    <Form.Item
                        name="name"
                        label="Product Name"
                        rules={[{ required: true, message: 'Please input the name of the product!' }]}
                    >
                        <Input placeholder="Enter product name" />
                    </Form.Item>

                    <Form.Item
                        name="category"
                        label="Category"
                        rules={[{ required: true, message: 'Please input the category!' }]}
                    >
                        <Input placeholder="e.g., Electronics, Furniture" />
                    </Form.Item>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                        <Form.Item
                            name="price"
                            label="Price"
                            rules={[{ required: true, message: 'Please input the price!' }]}
                        >
                            <InputNumber
                                min={0}
                                precision={2}
                                style={{ width: '100%' }}
                                prefix="$"
                                placeholder="0.00"
                            />
                        </Form.Item>

                        <Form.Item
                            name="quantity"
                            label="Quantity"
                            rules={[{ required: true, message: 'Please input quantity!' }]}
                        >
                            <InputNumber min={0} style={{ width: '100%' }} />
                        </Form.Item>
                    </div>

                    <Form.Item
                        label="Unit of Measure (UoM)"
                        name="uom"
                        initialValue="Units"
                    >
                        <Select placeholder="Select UoM">
                            <Option value="Units">Units</Option>
                            <Option value="Kg">Kilograms (Kg)</Option>
                            <Option value="Liters">Liters</Option>
                            <Option value="Meters">Meters</Option>
                            <Option value="Sheets">Sheets</Option>
                            <Option value="Rolls">Rolls</Option>
                            <Option value="Sets">Sets</Option>
                            <Option value="Pairs">Pairs</Option>
                            <Option value="Boxes">Boxes</Option>
                        </Select>
                    </Form.Item>

                    <Form.Item
                        label="Barcode"
                        name="barcode"
                    >
                        <Input placeholder="Product barcode (optional)" />
                    </Form.Item>

                    <Form.Item
                        label="Supplier"
                        name="supplier_id"
                    >
                        <Select placeholder="Select a supplier" allowClear>
                            {suppliers.map((supplier: any) => (
                                <Option key={supplier.id} value={supplier.id}>
                                    {supplier.name}
                                </Option>
                            ))}
                        </Select>
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default Products;
