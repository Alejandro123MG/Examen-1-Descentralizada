// SPDX-License-Identifier: MIT
pragma solidity ^0.8.0;

contract MultiSignPaymentWallet {
    address[] public owners;
    uint public requiredApprovals;
    mapping(address => bool) public isOwner;

    struct Transaction {
        uint id;
        address to;
        uint amount;
        uint approvalCount;
        bool executed;
    }

    Transaction[] public transactions;
    uint public nextTransactionId;
    mapping(uint => mapping(address => bool)) public approvals;

    // Mapeo para almacenar los aprobadores de cada transacción
    mapping(uint => address[]) private transactionApprovers;
    // Mapeo para almacenar el timestamp de cada aprobación
    mapping(uint => mapping(address => uint256)) public approvalTimestamps;

    // Contratos pagos
    address[] public payees;
    mapping(address => uint) public shares;
    uint256 public totalShares;

    //--------------------------------------
    uint256 private _status;

    modifier nonReentrant() {
        require(_status != 2, "Reentrancy Guard: Reentrant call");
        _status = 2;
        _;
        _status = 1;
    }

    event Deposit(address indexed sender, uint amount);
    event TransactionSubmitted(uint indexed txId, address indexed to, uint amount);
    event TransactionApproved(uint indexed txId, address owner);
    event TransactionExecuted(uint indexed txId, address indexed to, uint amount);
    event PaymentReleased(address indexed payee, uint amount);

    modifier onlyOwner() {
        require(isOwner[msg.sender], "Not owner");
        _;
    }

    constructor(
        address[] memory _owners,
        uint _requiredApprovals,
        address[] memory _payees,
        uint256[] memory _shares
    ) {
        _status = 1;
        require(_owners.length > 0, "Must have owners");
        require(_requiredApprovals > 0 && _requiredApprovals <= _owners.length, "Invalid Approvals");

        for (uint i = 0; i < _owners.length; i++) {
            address owner = _owners[i];
            require(owner != address(0), "Invalid Address");
            require(!isOwner[owner], "Owner not unique");
            isOwner[owner] = true;
            owners.push(owner);
        }

        requiredApprovals = _requiredApprovals;

        require(_payees.length == _shares.length, "Length mismatch");
        require(_payees.length > 0, "No payees");

        for (uint i = 0; i < _payees.length; i++) {
            require(_payees[i] != address(0), "Invalid address");
            require(_shares[i] > 0, "Shares must be > 0");
            payees.push(_payees[i]);
            shares[_payees[i]] = _shares[i];
            totalShares += _shares[i];
        }
    }

    function deposit() public payable {
        require(msg.value > 0, "Must send Ether");
        emit Deposit(msg.sender, msg.value);
    }

    function submit(address _to, uint amount) external onlyOwner {
        require(_to != address(0), "Invalid Address");
        require(amount > 0, "Invalid Amount");

        uint txId = nextTransactionId++;

        transactions.push(
            Transaction({
                id: txId,
                to: _to,
                amount: amount,
                approvalCount: 0,
                executed: false
            })
        );

        emit TransactionSubmitted(txId, _to, amount);
    }

    function approveTransaction(uint txId) external onlyOwner {

        Transaction storage txn = transactions[txId];
        require(!txn.executed, "Transaction already executed");
        require(!approvals[txId][msg.sender], "Already approved");

        approvals[txId][msg.sender] = true;
        txn.approvalCount++;

        // Registrar el aprobador y el timestamp
        transactionApprovers[txId].push(msg.sender);
        approvalTimestamps[txId][msg.sender] = block.timestamp;

        emit TransactionApproved(txId, msg.sender);
    }

    function executeTransaction(uint txId) external onlyOwner nonReentrant {
        Transaction storage txn = transactions[txId];
        require(txn.approvalCount >= requiredApprovals, "Not enough approvals");
        require(!txn.executed, "Transaction already executed");

        txn.executed = true;
        (bool success, ) = payable(txn.to).call{value: txn.amount}("");
        require(success, "Transaction failed");
        emit TransactionExecuted(txId, txn.to, txn.amount);
    }

    function releasePayment() external onlyOwner nonReentrant {
        uint256 balance = address(this).balance;
        require(balance > 0, "No balance");

        for (uint256 i = 0; i < payees.length; i++) {
            address payee = payees[i];
            uint256 payment = (balance * shares[payee]) / totalShares;
            (bool success, ) = payee.call{value: payment}("");
            require(success, "Payment failed");
            emit PaymentReleased(payee, payment);
        }
    }

    function getTransactions() external view returns (Transaction[] memory) {
        return transactions;
    }

    function getTransactionApprovals(uint txId) external view returns (
        uint256 totalApprovals,
        address[] memory approversList,
        uint256[] memory timestamps
    ) {
        require(txId < transactions.length, "Transaction does not exist");

        address[] memory approvers = transactionApprovers[txId];
        uint256[] memory approvalTimes = new uint256[](approvers.length);

        for (uint i = 0; i < approvers.length; i++) {
            approvalTimes[i] = approvalTimestamps[txId][approvers[i]];
        }

        return (
            transactions[txId].approvalCount,
            approvers,
            approvalTimes
        );
    }

    function getBalance() external view returns (uint256) {
        return address(this).balance;
    }

    //--------------------------------------
    struct Product {
        uint id;
        string name;
        uint price;
        address seller;
        bool active;
    }

    uint public nextProductId;
    mapping(uint => Product) public products;
    mapping(address => uint[]) public purchases;

    event ProductAdded(uint id, string name, uint price, address seller);
    event ProductPurchased(uint id, address buyer, uint price);

    function addProduct(string memory _name, uint _price) external onlyOwner {
        require(_price > 0, "El precio debe ser mayor a 0");
        uint productId = nextProductId++;
        products[productId] = Product({
            id: productId,
            name: _name,
            price: _price,
            seller: msg.sender,
            active: true
        });
        emit ProductAdded(productId, _name, _price, msg.sender);
    }

    function buyProduct(uint _productId) external payable nonReentrant {
        Product storage product = products[_productId];
        require(product.active, "Producto no disponible");
        require(msg.value == product.price, "Monto incorrecto");

        emit Deposit(msg.sender, msg.value);

        purchases[msg.sender].push(_productId);
        emit ProductPurchased(_productId, msg.sender, product.price);
    }

    function buyMultipleProducts(uint[] memory _productIds) external payable nonReentrant {
        require(_productIds.length > 0, "Debe comprar al menos un producto");

        uint totalCost = 0;

        for (uint i = 0; i < _productIds.length; i++) {
            Product storage product = products[_productIds[i]];
            require(product.active, "Producto no disponible");
            totalCost += product.price;
        }

        require(msg.value == totalCost, "Monto incorrecto");

        emit Deposit(msg.sender, msg.value);

        for (uint i = 0; i < _productIds.length; i++) {
            purchases[msg.sender].push(_productIds[i]);
            emit ProductPurchased(_productIds[i], msg.sender, products[_productIds[i]].price);
        }
    }

    function disableProduct(uint _productId) external onlyOwner {
        products[_productId].active = false;
    }

    function getAllProducts() external view returns (Product[] memory) {
        Product[] memory all = new Product[](nextProductId);
        for (uint i = 0; i < nextProductId; i++) {
            all[i] = products[i];
        }
        return all;
    }
}
