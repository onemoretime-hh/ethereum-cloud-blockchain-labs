pragma solidity 0.5.1;

contract Migrations {
    address public owner;
    uint256 public last_completed_migration;
    constructor() public { owner = msg.sender; }
    modifier restricted() { require(msg.sender == owner, "owner only"); _; }
    function setCompleted(uint256 completed) public restricted {
        last_completed_migration = completed;
    }
}
