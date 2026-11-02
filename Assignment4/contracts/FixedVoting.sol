pragma solidity 0.5.1;
import "./SafeMath.sol";

contract FixedVoting {
    using SafeMath for uint256;
    mapping(address => uint256) public remainingVotes;
    uint256[] public candidates;
    address public owner;
    bool public hasEnded = false;

    modifier notEnded() { require(!hasEnded, "voting ended"); _; }
    constructor(uint256 amountOfCandidates) public {
        candidates.length = amountOfCandidates;
        owner = msg.sender;
    }
    function buyVotes() public payable notEnded {
        require(msg.value >= 1 ether, "at least one ether");
        remainingVotes[msg.sender] = remainingVotes[msg.sender].add(msg.value / 1 ether);
        msg.sender.transfer(msg.value % 1 ether);
    }
    function vote(uint256 candidateID, uint256 amountOfVotes) public notEnded {
        require(candidateID < candidates.length, "invalid candidate");
        remainingVotes[msg.sender] = remainingVotes[msg.sender].sub(amountOfVotes);
        candidates[candidateID] = candidates[candidateID].add(amountOfVotes);
    }
    function payoutVotes(uint256 amount) public notEnded {
        uint256 refund = amount.mul(1 ether);
        remainingVotes[msg.sender] = remainingVotes[msg.sender].sub(amount);
        msg.sender.transfer(refund);
    }
    function endVoting() public notEnded {
        require(msg.sender == owner, "owner only");
        hasEnded = true;
        msg.sender.transfer(address(this).balance);
    }
    function displayBalanceInEther() public view returns (uint256) {
        return address(this).balance / 1 ether;
    }
}
