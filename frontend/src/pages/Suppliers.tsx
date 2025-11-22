import React, { useEffect, useState } from 'react';
import { Table, Button, Modal, Form, Input, Popconfirm, message } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined, ShopOutlined, DownloadOutlined } from '@ant-design/icons';
import { useSelector, useDispatch } from 'react-redux';
import { getSuppliers, createSupplier, updateSupplier, deleteSupplier, reset } from '../features/suppliers/supplierSlice';
import type { RootState, AppDispatch } from '../app/store';
import PageHeader from '../components/PageHeader';
import ActionToolbar from '../components/ActionToolbar';

const Suppliers: React.FC = () => {
    const dispatch = useDispatch<AppDispatch>();
    const { suppliers, isLoading } = useSelector((state: RootState) => state.suppliers);

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingSupplier, setEditingSupplier] = useState<any>(null);
    const [form] = Form.useForm();
    const [searchText, setSearchText] = useState('');

    useEffect(() => {
        dispatch(getSuppliers());
        return () => {
            dispatch(reset());
        };
    }, [dispatch]);

    const showModal = (supplier?: any) => {
        if (supplier) {
            setEditingSupplier(supplier);
            form.setFieldsValue(supplier);
        } else {
            setEditingSupplier(null);
            form.resetFields();
        }
        setIsModalOpen(true);
    };

    const handleCancel = () => {
        setIsModalOpen(false);
        form.resetFields();
        setEditingSupplier(null);
    };

    const handleSubmit = async (values: any) => {
        try {
            if (editingSupplier) {
                await dispatch(updateSupplier({ id: editingSupplier.id, supplierData: values })).unwrap();
                message.success('Supplier updated successfully');
            } else {
                await dispatch(createSupplier(values)).unwrap();
                message.success('Supplier added successfully');
            }
            setIsModalOpen(false);
            form.resetFields();
            setEditingSupplier(null);
            dispatch(getSuppliers());
        } catch (error: any) {
            message.error(error || 'Failed to save supplier');
        }
    };

    const handleDelete = async (id: number) => {
        try {
            await dispatch(deleteSupplier(id)).unwrap();
            message.success('Supplier deleted successfully');
            dispatch(getSuppliers());
        } catch (error: any) {
            message.error(error || 'Failed to delete supplier');
        }
    };

    // Filter suppliers
    const filteredSuppliers = suppliers.filter(supplier =>
        supplier.name.toLowerCase().includes(searchText.toLowerCase()) ||
        supplier.contact_person?.toLowerCase().includes(searchText.toLowerCase()) ||
        supplier.email?.toLowerCase().includes(searchText.toLowerCase())
    );

    const columns = [
        {
            title: 'Name',
            dataIndex: 'name',
            key: 'name',
            sorter: (a: any, b: any) => a.name.localeCompare(b.name),
        },
        {
            title: 'Contact Person',
            dataIndex: 'contact_person',
            key: 'contact_person',
            render: (text: string) => text || <span style={{ color: '#999' }}>-</span>,
        },
        {
            title: 'Email',
            dataIndex: 'email',
            key: 'email',
            render: (text: string) => text || <span style={{ color: '#999' }}>-</span>,
        },
        {
            title: 'Phone',
            dataIndex: 'phone',
            key: 'phone',
            render: (text: string) => text || <span style={{ color: '#999' }}>-</span>,
        },
        {
            title: 'Address',
            dataIndex: 'address',
            key: 'address',
            render: (text: string) => text ? (
                <span style={{ maxWidth: 200, display: 'inline-block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {text}
                </span>
            ) : <span style={{ color: '#999' }}>-</span>,
        },
        {
            title: 'Actions',
            key: 'actions',
            render: (_: any, record: any) => (
                <div style={{ display: 'flex', gap: 8 }}>
                    <Button
                        type="link"
                        icon={<EditOutlined />}
                        onClick={() => showModal(record)}
                    >
                        Edit
                    </Button>
                    <Popconfirm
                        title="Delete supplier"
                        description="Products linked to this supplier will have their supplier removed."
                        onConfirm={() => handleDelete(record.id)}
                        okText="Yes"
                        cancelText="No"
                    >
                        <Button type="link" danger icon={<DeleteOutlined />}>
                            Delete
                        </Button>
                    </Popconfirm>
                </div>
            ),
        },
    ];

    return (
        <div>
            <PageHeader
                title="Suppliers"
                icon={<ShopOutlined />}
                breadcrumbs={[
                    { title: 'Home', path: '/' },
                    { title: 'Suppliers' },
                ]}
                actions={
                    <>
                        <Button icon={<DownloadOutlined />}>Export</Button>
                        <Button type="primary" icon={<PlusOutlined />} onClick={() => showModal()}>
                            Add Supplier
                        </Button>
                    </>
                }
            />

            <div className="page-content">
                <ActionToolbar
                    leftActions={
                        <Input.Search
                            placeholder="Search suppliers..."
                            style={{ width: 300 }}
                            onChange={(e) => setSearchText(e.target.value)}
                            allowClear
                        />
                    }
                    rightActions={
                        <span style={{ color: '#666', fontSize: 14 }}>
                            {filteredSuppliers.length} suppliers
                        </span>
                    }
                />

                <Table
                    columns={columns}
                    dataSource={filteredSuppliers}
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
                title={editingSupplier ? 'Edit Supplier' : 'Add Supplier'}
                open={isModalOpen}
                onCancel={handleCancel}
                footer={null}
                width={600}
            >
                <Form
                    form={form}
                    layout="vertical"
                    onFinish={handleSubmit}
                >
                    <Form.Item
                        label="Name"
                        name="name"
                        rules={[{ required: true, message: 'Please enter supplier name' }]}
                    >
                        <Input placeholder="Supplier name" />
                    </Form.Item>

                    <Form.Item
                        label="Contact Person"
                        name="contact_person"
                    >
                        <Input placeholder="Contact person name" />
                    </Form.Item>

                    <Form.Item
                        label="Email"
                        name="email"
                        rules={[{ type: 'email', message: 'Please enter a valid email' }]}
                    >
                        <Input placeholder="email@example.com" />
                    </Form.Item>

                    <Form.Item
                        label="Phone"
                        name="phone"
                    >
                        <Input placeholder="+1-555-0100" />
                    </Form.Item>

                    <Form.Item
                        label="Address"
                        name="address"
                    >
                        <Input.TextArea rows={3} placeholder="Full address" />
                    </Form.Item>

                    <Form.Item>
                        <Button type="primary" htmlType="submit" block loading={isLoading}>
                            {editingSupplier ? 'Update' : 'Add'} Supplier
                        </Button>
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
};

export default Suppliers;
